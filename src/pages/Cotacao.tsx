import { useState, useEffect, useRef, Fragment, useCallback, memo } from "react";
import { prepareWhatsApp, readProgress, restoreQuote, takeQuoteLink } from "@/lib/quoteResume";
import { supabase } from "@/integrations/supabase/client";
import { debounce } from "@/lib/debounce";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { trackCotacaoSubmit, trackWhatsAppClick } from "@/lib/tracking";
import { escapeHtml } from "@/lib/utils";
import { safeInvoke, handleSupabaseError } from "@/lib/supabase-helpers";
import { savePartialQuote } from "@/lib/leadsApi";
import { useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cotacaoSchema as formSchema } from "@/lib/leadValidation";
import type { z } from "zod";
import Header from "@/components/Header";
import FAQSchema from "@/components/FAQSchema";
import HowToSchema from "@/components/HowToSchema";
import Footer from "@/components/Footer";
import PageMeta from "@/components/PageMeta";
import HeroInsuranceCarousel from "@/components/HeroInsuranceCarousel";
import { buildWhatsAppUrl, openWhatsAppOrFallback } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import QuoteRequestFields from "@/components/QuoteRequestFields";
import { logForgottenQuote } from "@/lib/quoteHistory";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { toast } from "sonner";
import { Phone, CheckCircle2, ShieldCheck, Clock, Award, Building, User as UserIcon, Mail, Info } from "lucide-react";
import InputMask from "react-input-mask";

type AssetField = { key: string; label: string; placeholder?: string; type?: "text" | "textarea" };
const ASSET_FIELDS_BY_TYPE: Record<string, AssetField[]> = {
  auto: [
    { key: "modelo", label: "Marca / Modelo", placeholder: "Ex: Honda Civic EXL" },
    { key: "ano", label: "Ano do veículo", placeholder: "Ex: 2022" },
    { key: "cep", label: "CEP de pernoite", placeholder: "07000-000" },
  ],
  residencial: [
    { key: "tipoImovel", label: "Tipo do imóvel", placeholder: "Casa ou apartamento" },
    { key: "cep", label: "CEP", placeholder: "07000-000" },
    { key: "valor", label: "Valor estimado do imóvel", placeholder: "R$ 500.000" },
  ],
  empresarial: [
    { key: "razaoSocial", label: "Razão social / CNPJ", placeholder: "Empresa LTDA" },
    { key: "ramo", label: "Ramo de atividade", placeholder: "Ex: Logística, indústria" },
    { key: "faturamento", label: "Faturamento mensal aprox.", placeholder: "R$ 100 mil" },
  ],
  frota: [
    { key: "qtdVeiculos", label: "Quantidade de veículos", placeholder: "Ex: 8" },
    { key: "tipoFrota", label: "Tipo (leve / pesado / misto)", placeholder: "Pesado" },
    { key: "uso", label: "Uso principal", placeholder: "Carga, entregas, passageiros" },
  ],
  vida: [
    { key: "idade", label: "Idade", placeholder: "Ex: 38" },
    { key: "cobertura", label: "Cobertura desejada", placeholder: "R$ 500.000" },
    { key: "profissao", label: "Profissão", placeholder: "Ex: Engenheiro" },
  ],
  saude: [
    { key: "qtdVidas", label: "Quantidade de vidas", placeholder: "Ex: 3" },
    { key: "idades", label: "Idades (separadas por vírgula)", placeholder: "35, 32, 8" },
    { key: "perfil", label: "Perfil", placeholder: "PF, MEI ou PJ" },
  ],
  viagem: [
    { key: "destino", label: "Destino", placeholder: "Ex: Europa, EUA, Nacional" },
    { key: "viajantes", label: "Nº de viajantes", placeholder: "Ex: 2" },
    { key: "datas", label: "Período da viagem", placeholder: "10/03 a 25/03/2026" },
  ],
  fianca: [
    { key: "valorAluguel", label: "Valor do aluguel", placeholder: "R$ 2.500" },
    { key: "cidade", label: "Cidade do imóvel", placeholder: "Guarulhos / SP" },
    { key: "finalidade", label: "Finalidade", placeholder: "Residencial ou comercial" },
  ],
  rc: [
    { key: "profissao", label: "Profissão / atividade", placeholder: "Médico, engenheiro..." },
    { key: "faturamento", label: "Faturamento anual aprox.", placeholder: "R$ 500 mil" },
  ],
  agro: [
    { key: "equipamentoAgro", label: "Máquina, cultura ou atividade", placeholder: "Ex: trator, drone agrícola, lavoura de café" },
    { key: "municipioAgro", label: "Município / UF da operação", placeholder: "Ex: Sorriso / MT" },
    { key: "detalhesAgro", label: "Dados do bem e da operação", placeholder: "Marca, modelo, ano, valor, uso, transporte e existência de financiamento", type: "textarea" },
  ],
  outros: [
    { key: "detalhes", label: "Conte o que precisa proteger", placeholder: "Descreva o seu caso", type: "textarea" },
  ],
};
const ASSET_FIELD_LABELS: Record<string, string> = Object.values(ASSET_FIELDS_BY_TYPE)
  .flat()
  .reduce((acc, f) => ({ ...acc, [f.key]: f.label }), {});

const QuotePreview = memo(function QuotePreview({ control }: { control: Control<z.infer<typeof formSchema>> }) {
  // A digitação atualiza só este resumo, sem redesenhar a página inteira.
  const [insuranceType, name, phone] = useWatch({
    control,
    name: ["insuranceType", "name", "phone"],
    exact: true,
  });

  return (
    <div className="p-6 rounded-3xl bg-white border border-primary/20 shadow-xl shadow-primary/5 overflow-hidden relative group">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <ShieldCheck className="w-24 h-24 text-primary" />
      </div>

      <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
        <Info className="w-4 h-4 text-primary" /> Resumo da sua Proteção
      </h3>

      <div className="space-y-4 relative z-10">
        <div className="flex justify-between items-center pb-3 border-b border-slate-100">
          <span className="text-sm text-slate-500 flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Produto:</span>
          <span className="text-sm font-bold text-primary bg-primary/5 px-3 py-1 rounded-full capitalize">
            {insuranceType || "Selecionando..."}
          </span>
        </div>

        {name && (
          <div className="flex justify-between items-center pb-3 border-b border-slate-100 animate-in fade-in slide-in-from-left-2">
            <span className="text-sm text-slate-500 flex items-center gap-2"><UserIcon className="w-4 h-4" /> Titular:</span>
            <span className="text-sm font-semibold text-slate-700">{name}</span>
          </div>
        )}

        {phone && (
          <div className="flex justify-between items-center pb-3 border-b border-slate-100 animate-in fade-in slide-in-from-left-2">
            <span className="text-sm text-slate-500 flex items-center gap-2"><Phone className="w-4 h-4" /> Contato:</span>
            <span className="text-sm font-semibold text-slate-700">{phone}</span>
          </div>
        )}

        <div className="pt-2">
          <p className="text-[11px] text-slate-400 italic">
            * As propostas reais dependem da análise das seguradoras parceiras em Guarulhos.
          </p>
        </div>
      </div>
    </div>
  );
});

const Cotacao = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [partialId, setPartialId] = useState<string | null>(() => localStorage.getItem("partial_quote_id"));
  const [searchParams] = useSearchParams();
  const [assetData, setAssetData] = useState<Record<string, string>>({});
  const updateAsset = (k: string, v: string) =>
    setAssetData((prev) => ({ ...prev, [k]: v }));
  const pendingResume = useRef<ReturnType<typeof restoreQuote> | null>(null);
  const [sharing, setSharing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const VALID_TYPES = ["auto","vida","residencial","viagem","saude","empresarial","frota","rc","outros", "planos-de-saude", "agronegocio", "seguro-celular", "seguro-transporte", "seguro-fianca"] as const;
  const tipoParam = (searchParams.get("tipo") || "").toLowerCase();
  
  const categoryToValue: Record<string, string> = {
    "seguro-auto": "auto",
    "seguro-vida": "vida",
    "seguro-residencial": "residencial",
    "seguro-viagem": "viagem",
    "planos-de-saude": "saude",
    "seguro-empresarial": "empresarial",
    "seguro-frota": "frota",
    "agro": "agro",
    "agronegocio": "agro",
    "seguro-agro": "agro",
    "seguro-transporte": "frota",
    "seguro-fianca": "residencial",
    "rc": "rc"
  };

  const initialType = categoryToValue[tipoParam] || ((VALID_TYPES as readonly string[]).includes(tipoParam) ? tipoParam : "");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      insuranceType: initialType,
      message: "",
    },
  });

  // Never mix an incoming snapshot with a draft already saved on this device.
  useEffect(() => {
    const link = takeQuoteLink();
    if (link) pendingResume.current = restoreQuote(link);
    if (pendingResume.current) {
      let active = true;
      setRestoring(true);
      setPartialId(null);
      pendingResume.current.then(({ values, step: savedStep }) => {
        if (!active) return;
        form.reset(values);
        setStep(savedStep);
        toast.info("Confira os dados do link antes de enviar a cotação.");
      }).catch(() => {
        if (active) toast.error("Não foi possível abrir o link. Ele pode ter expirado ou estar indisponível.");
      }).finally(() => {
        if (active) setRestoring(false);
      });
      return () => { active = false; };
    }
    const savedProgress = localStorage.getItem("cotacao_progress");
    if (savedProgress) {
      try {
        const { values, step: savedStep } = readProgress(JSON.parse(savedProgress));
        if (!tipoParam || values.insuranceType === initialType) {
          form.reset(values);
          setStep(savedStep);
          toast.info("Retomamos seu progresso de onde você parou!", { duration: 4000 });
        }
      } catch {
        // Ignore invalid local data without logging personal information.
      }
    }
  }, []);

  // Debounced cloud save for automatic reminders
  const saveToCloud = useCallback(
    debounce(async (values: any, currentStep: number) => {
      const dataToSave = {
        name: values.name,
        email: values.email,
        phone: values.phone,
        insurance_type: values.insuranceType,
        current_step: currentStep,
        data: values,
        last_activity: new Date().toISOString()
      };

      if (partialId) {
        await savePartialQuote({ id: partialId, ...dataToSave });
      } else {
        const { id, error } = await savePartialQuote(dataToSave);
        if (id && !error) {
          setPartialId(id);
          localStorage.setItem("partial_quote_id", id);
        }
      }
    }, 2000),
    [partialId]
  );

  // Improved saving logic: update local immediately, cloud with debounce per field
  const handleFieldBlur = useCallback((fieldName: string, value: any) => {
    const currentValues = form.getValues();
    const updatedValues = { ...currentValues, [fieldName]: value };
    
    // A newly imported snapshot must not reuse the previous draft after a reload.
    if (pendingResume.current && !partialId) localStorage.removeItem("partial_quote_id");
    localStorage.setItem("cotacao_progress", JSON.stringify({ values: updatedValues, step }));
    
    // Cloud save if we have enough identifying info
    if (updatedValues.name || updatedValues.phone || updatedValues.email) {
      saveToCloud(updatedValues, step);
    }
  }, [form, step, saveToCloud]);

  useEffect(() => {
    if (initialType && form.getValues("insuranceType") !== initialType) {
      form.setValue("insuranceType", initialType, { shouldValidate: true });
    }
  }, [initialType]);

  const nextStep = async () => {
    let fields: (keyof z.infer<typeof formSchema>)[] = [];
    if (step === 1) fields = ["insuranceType"];
    if (step === 2) fields = []; // dados do bem são opcionais
    
    const isValid = await form.trigger(fields);
    if (isValid) {
      const next = step + 1;
      setStep(next);
      
      // Log step progression in history
      if (partialId) {
        const values = form.getValues();
        await supabase.from("lead_quote_history").insert({
          partial_quote_id: partialId,
          step_reached: next,
          snapshot: values
        });
      }
    }
  };

  const prevStep = () => setStep(step - 1);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);

    // Serializa dados do bem em texto legível
    const assetLines = Object.entries(assetData)
      .filter(([, v]) => v && String(v).trim())
      .map(([k, v]) => `*${ASSET_FIELD_LABELS[k] || k}:* ${v}`);
    
    const assetBlock = assetLines.length
      ? `\nDados do seguro:\n${assetLines.join("\n")}`
      : "";
    const mergedMessage = `${values.message || "Não informada"}${assetBlock}`;


    const ctaOptions = {
      origem: "cotacao_formulario_etapas",
      extraLines: [
        `*Solicitação de Cotação - Patro Seguros*`,
        `*Lead:* ${values.name}`,
        `*Contato:* ${values.phone}`,
        `*Produto:* ${values.insuranceType}`,
        `---`,
        ...assetLines,
        `*Mensagem:* ${values.message || "Não informada"}`,
        `---`,
        `Olá! Acabei de enviar minha cotação pelo site e gostaria de agilizar o atendimento.`
      ],
    };
    const waUrl = buildWhatsAppUrl(ctaOptions);

    const textBody = `Nome: ${values.name}\nE-mail: ${values.email}\nTelefone: ${values.phone}\nCidade: ${assetData.quote_city?.trim() || assetData.cidade?.trim() || "Não informada"}\nTipo de Seguro: ${values.insuranceType}\nMensagem: ${mergedMessage}`;
    const assetRowsHtml = assetLines
      .map((l) => {
        const [labelRaw, ...rest] = l.replace(/^- /, "").split(":");
        const val = rest.join(":").trim();
        return `<tr><td style="padding:6px;border:1px solid #ddd"><strong>${escapeHtml(labelRaw)}</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(val)}</td></tr>`;
      })
      .join("");
    const htmlBody = `<h2>Nova Solicitação de Cotação</h2><table style="border-collapse:collapse;width:100%"><tr><td style="padding:6px;border:1px solid #ddd"><strong>Nome</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(values.name)}</td></tr><tr><td style="padding:6px;border:1px solid #ddd"><strong>E-mail</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(values.email)}</td></tr><tr><td style="padding:6px;border:1px solid #ddd"><strong>Telefone</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(values.phone)}</td></tr><tr><td style="padding:6px;border:1px solid #ddd"><strong>Tipo de Seguro</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(values.insuranceType)}</td></tr>${assetRowsHtml}<tr><td style="padding:6px;border:1px solid #ddd"><strong>Mensagem</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(values.message || "Não informada")}</td></tr></table>`;

    // Read attribution captured at landing (UTMs, referrer) for lead row.
    let attribution: Record<string, string> = {};
    try {
      attribution = JSON.parse(sessionStorage.getItem("patro_attribution") || "{}");
    } catch { /* noop */ }

    const { data: invokeData } = await safeInvoke<{ success?: boolean; leadId?: string | null }>(
      "send-form-email",
      {
        subject: `Solicitação de Cotação: ${values.name} (${values.insuranceType})`,
        textBody,
        htmlBody,
        lead: {
          full_name: values.name,
          email: values.email,
          phone: values.phone,
          insurance_type: values.insuranceType,
          source_page: "/cotacao",
          source_origin: "cotacao_formulario_etapas",
          utm_source: attribution.utm_source,
          utm_medium: attribution.utm_medium,
          utm_campaign: attribution.utm_campaign,
          raw_data: {
            asset: assetData,
            message: values.message || null,
            referrer: attribution.referrer,
            landing_page: attribution.landing_page,
            utm_term: attribution.utm_term,
            utm_content: attribution.utm_content,
          },
        },
      },
    );
    if (!invokeData?.success) {
      setIsSubmitting(false);
      toast.error("Não foi possível confirmar o envio por e-mail. Seus dados foram mantidos; tente novamente.");
      return;
    }
    const leadId = invokeData.leadId ?? null;

    localStorage.removeItem("cotacao_progress");
    localStorage.removeItem("partial_quote_id");
    trackCotacaoSubmit(values.insuranceType, { origin: "cotacao_formulario_etapas" });
    trackWhatsAppClick("formulario-etapas", {
      origin: "cotacao_formulario_etapas",
      insuranceType: values.insuranceType,
    });
    try {
      window.gtag?.("event", "clique_whatsapp_cotacao", {
        event_category: "cotacao",
        origem: "cotacao_formulario_etapas",
        tipo_de_seguro: values.insuranceType,
        url_destino: waUrl.split(/[?#]/, 1)[0],
      });
    } catch {
      /* noop */
    }

    // Persist success payload for the obrigado page, then redirect.
    try {
      sessionStorage.setItem(
        "patro_cotacao_success",
        JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone,
          insuranceType: values.insuranceType,
          message: values.message || "",
          assetLines,
          waUrl,
          leadId,
          submittedAt: Date.now(),
        }),
      );
    } catch { /* noop */ }

    // Try to open WhatsApp natively (best effort). The obrigado page also
    // provides a manual button if the popup was blocked.
    openWhatsAppOrFallback(ctaOptions, (msg, opts) => toast.error(msg, opts));

    setIsSubmitting(false);
    navigate("/cotacao/obrigado");
  };

  const faqs = [
    {
      q: "Quanto tempo demora para receber a cotação?",
      a: "Nosso compromisso é enviar as melhores propostas em até 2 horas úteis após o recebimento dos seus dados."
    },
    {
      q: "Preciso pagar algo pela consultoria?",
      a: "Não! A consultoria e a cotação são 100% gratuitas e sem compromisso."
    },
    {
      q: "Com quais seguradoras vocês trabalham?",
      a: "Trabalhamos com as 16 maiores seguradoras do Brasil, incluindo Porto Seguro, Allianz, Tokio Marine, Liberty, Bradesco e SulAmérica."
    },
    {
      q: "Como vou receber as propostas?",
      a: "Você receberá um comparativo detalhado diretamente no seu WhatsApp ou e-mail, conforme sua preferência."
    }
  ];

  return (
    <Fragment>
      <PageMeta title="Cotação de Seguro em Guarulhos | Patro Seguros" description="Solicite sua cotação de seguro em Guarulhos gratuitamente. Comparamos auto, residencial, vida e empresarial entre as melhores seguradoras do Brasil." noindex />
      <FAQSchema faqs={faqs.map(f => ({ question: f.q, answer: f.a }))} />
      <Header />
      <main id="main-content" className="outline-none bg-slate-50/50">
        {/* Hero Section */}
        <section className="relative pt-12 pb-24 lg:pt-20 lg:pb-32 overflow-hidden">
          <div className="absolute inset-0 bg-primary/5 -skew-y-3 origin-top-left -z-10" />
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-bold mb-6">
                <ShieldCheck className="w-4 h-4" /> Atendimento Especializado em Guarulhos
              </div>
              <h1 className="text-4xl lg:text-6xl font-bold tracking-tight text-slate-900 mb-6">
                Sua Cotação Pronta em <span className="text-primary italic">Até 2 Horas</span>
              </h1>
              <p className="text-lg lg:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
                Comparamos as 16 maiores seguradoras do país para encontrar a cobertura ideal com o menor custo para você ou sua empresa.
              </p>
            </div>
          </div>
        </section>

        {/* Form Section */}
        <section className="-mt-16 pb-20">
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Column: Social Proof & Dynamic Preview */}
              <div className="lg:col-span-5 space-y-8 lg:sticky lg:top-24">
                <QuotePreview control={form.control} />

                <div className="space-y-6">
                  <h2 className="text-2xl lg:text-3xl font-bold text-slate-900">Por que escolher a Patro?</h2>
                  <div className="space-y-4">
                    {[
                      { icon: <Clock className="w-5 h-5" />, title: "Agilidade Real", text: "Propostas enviadas em tempo recorde." },
                      { icon: <Award className="w-5 h-5" />, title: "Expertise Local", text: "Especialistas no mercado de Guarulhos e SP." },
                      { icon: <CheckCircle2 className="w-5 h-5" />, title: "Independência", text: "Trabalhamos para você, não para a seguradora." },
                    ].map((item, i) => (
                      <div key={i} className="flex gap-4 p-4 rounded-xl bg-white border border-slate-100 shadow-sm">
                        <div className="shrink-0 w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                          {item.icon}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900">{item.title}</h4>
                          <p className="text-sm text-slate-500">{item.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 rounded-2xl bg-slate-900 text-white relative overflow-hidden">
                  <div className="relative z-10">
                    <p className="text-slate-400 text-sm font-medium mb-4 italic">"Atendimento impecável! Recebi as opções pelo WhatsApp muito rápido e consegui economizar R$ 600 no seguro da minha frota."</p>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary">RG</div>
                      <div>
                        <p className="font-bold text-sm">Ricardo G.</p>
                        <p className="text-xs text-slate-500">Empresário em Guarulhos</p>
                      </div>
                    </div>
                  </div>
                  <div className="absolute -right-4 -bottom-4 text-white/5 font-serif text-9xl">“</div>
                </div>
              </div>

              {/* Right Column: Form */}
              <div className="lg:col-span-7">
                <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 p-6 lg:p-10">
                  <div className="mb-8">
                    <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                      <span>Etapa {step} de 3</span>
                      <span>{Math.round((step / 3) * 100)}% concluído</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all duration-500 ease-out"
                        style={{ width: `${(step / 3) * 100}%` }}
                      />
                    </div>
                  </div>

                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      {restoring && <p role="status">Abrindo sua cotação…</p>}
                      {!restoring && step === 1 && (
                        <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                          <FormField
                            control={form.control}
                            name="insuranceType"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 font-bold text-lg mb-4 block">O que você deseja proteger hoje?</FormLabel>
                                <FormControl>
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                    {[
                                      { value: "auto", label: "Auto", icon: "🚗" },
                                      { value: "vida", label: "Vida", icon: "🛡️" },
                                      { value: "residencial", label: "Casa", icon: "🏠" },
                                      { value: "saude", label: "Saúde", icon: "🏥" },
                                      { value: "empresarial", label: "Empresa", icon: "🏢" },
                                      { value: "frota", label: "Frota", icon: "🚛" },
                                      { value: "fianca", label: "Aluguel", icon: "🔑" },
                                      { value: "viagem", label: "Viagem", icon: "✈️" },
                                      { value: "agro", label: "Agro", icon: "🌾" },
                                      { value: "outros", label: "Outros", icon: "✨" },
                                    ].map((opt) => (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => {
                                          field.onChange(opt.value);
                                          nextStep();
                                        }}
                                        className={`p-4 rounded-2xl border-2 transition-all text-center flex flex-col items-center gap-2 group ${
                                          field.value === opt.value 
                                            ? "border-primary bg-primary/5 shadow-md shadow-primary/10" 
                                            : "border-slate-100 hover:border-slate-200 hover:bg-slate-50"
                                        }`}
                                      >
                                        <span className="text-2xl group-hover:scale-110 transition-transform">{opt.icon}</span>
                                        <span className={`text-sm font-bold ${field.value === opt.value ? "text-primary" : "text-slate-600"}`}>
                                          {opt.label}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      )}

                      {step === 2 && (
                        <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                          <h3 className="text-xl font-bold text-slate-900 mb-2">Conte um pouco sobre o que vamos proteger</h3>
                          <p className="text-sm text-slate-500 mb-4">Tudo opcional — quanto mais detalhes, mais precisa fica sua cotação.</p>
                          {(ASSET_FIELDS_BY_TYPE[form.watch("insuranceType")] || ASSET_FIELDS_BY_TYPE.outros).map((f) => (
                            <div key={f.key} className="space-y-2">
                              <label htmlFor={`cotacao-asset-${f.key}`} className="text-slate-700 font-semibold text-sm">{f.label}</label>
                              {f.type === "textarea" ? (
                                <Textarea
                                  id={`cotacao-asset-${f.key}`}
                                  placeholder={f.placeholder}
                                  className="min-h-[100px] bg-slate-50"
                                  value={assetData[f.key] || ""}
                                  onChange={(e) => updateAsset(f.key, e.target.value)}
                                />
                              ) : (
                                <Input
                                  id={`cotacao-asset-${f.key}`}
                                  placeholder={f.placeholder}
                                  className="h-12 bg-slate-50 border-slate-200 focus:bg-white transition-all"
                                  value={assetData[f.key] || ""}
                                  onChange={(e) => updateAsset(f.key, e.target.value)}
                                />
                              )}
                            </div>
                          ))}
                          <div className="pt-4 flex gap-3">
                            <Button type="button" variant="ghost" onClick={prevStep} className="flex-1 h-12">Voltar</Button>
                            <Button type="button" onClick={nextStep} className="flex-[2] h-12 text-lg font-bold">Próximo Passo</Button>
                          </div>
                        </div>
                      )}

                      {step === 3 && (
                        <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                          <h3 className="text-xl font-bold text-slate-900 mb-2">Como podemos te enviar a cotação?</h3>
                          <p className="text-sm text-slate-500 mb-4">Seu pedido será enviado por e-mail à equipe da Patro Seguros, que retornará pelos contatos informados.</p>
                          <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 font-semibold">Seu Nome</FormLabel>
                                <FormControl>
                                  <Input 
                                    placeholder="Digite seu nome" 
                                    className="h-12 bg-slate-50" 
                                    {...field} 
                                    onBlur={(e) => {
                                      field.onBlur();
                                      handleFieldBlur("name", e.target.value);
                                    }}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="phone"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 font-semibold">WhatsApp</FormLabel>
                                <FormControl>
                                  <InputMask
                                    mask="(99) 99999-9999"
                                    value={field.value}
                                    onChange={field.onChange}
                                    onBlur={(e: React.FocusEvent<HTMLInputElement>) => {
                                      field.onBlur();
                                      handleFieldBlur("phone", e.target.value);
                                    }}
                                  >
                                    {/* @ts-ignore */}
                                    {(inputProps: any) => (
                                      <Input 
                                        {...inputProps}
                                        placeholder="(11) 99999-9999" 
                                        className="h-12 bg-slate-50 border-slate-200 focus:bg-white transition-all" 
                                      />
                                    )}
                                  </InputMask>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 font-semibold">E-mail</FormLabel>
                                <FormControl>
                                  <Input 
                                    placeholder="seu@email.com" 
                                    className="h-12 bg-slate-50 border-slate-200 focus:bg-white transition-all" 
                                    {...field} 
                                    onChange={(e) => {
                                      field.onChange(e.target.value.toLowerCase().trim());
                                    }}
                                    onBlur={(e) => {
                                      field.onBlur();
                                      handleFieldBlur("email", e.target.value);
                                    }}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <QuoteRequestFields
                            city={assetData.quote_city || ""}
                            onCityChange={value => updateAsset("quote_city", value)}
                            disabled={isSubmitting}
                          />

                          <FormField
                            control={form.control}
                            name="message"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 font-semibold">Observações (opcional)</FormLabel>
                                <FormControl>
                                  <Textarea 
                                    placeholder="Algo a mais que devamos saber?"
                                    className="min-h-[90px] bg-slate-50"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <div className="pt-4 flex flex-col gap-4">
                            <Button 
                              type="button"
                              data-whatsapp-cta
                              variant="outline" 
                              size="sm"
                              className="w-full text-xs font-medium border-dashed text-slate-500"
                              disabled={sharing || isSubmitting}
                              aria-describedby="aviso-retomada"
                              onClick={async () => {
                                const tab = window.open("about:blank", "_blank");
                                if (tab) tab.opener = null;
                                setSharing(true);
                                try {
                                  const url = await prepareWhatsApp(form.getValues(), step);
                                  if (tab && !tab.closed) tab.location.replace(url);
                                  else if (!tab) window.location.assign(url);
                                } catch {
                                  tab?.close();
                                  toast.error("Não foi possível criar o link. Seus dados continuam no formulário.");
                                } finally {
                                  setSharing(false);
                                }
                              }}
                            >
                              {sharing ? "Preparando link…" : "Enviar link para continuar no WhatsApp"}
                            </Button>
                            <p id="aviso-retomada" className="text-xs text-slate-600">
                              Quem tiver o link poderá ver seus dados de contato e observações por 24 horas. Envie apenas para você.
                            </p>

                            <Button type="submit" size="lg" className="w-full h-14 text-lg font-bold shadow-xl shadow-primary/20" disabled={isSubmitting}>
                              {isSubmitting ? "Enviando..." : "Receber Cotação no WhatsApp"}
                            </Button>
                            <Button type="button" variant="ghost" onClick={prevStep} disabled={isSubmitting}>Voltar e revisar</Button>
                            <div className="flex items-center justify-center gap-4 text-xs text-slate-400">
                              <span className="flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Dados seguros</span>
                              <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Grátis</span>
                              <button 
                                type="button" 
                                onClick={() => {
                                  logForgottenQuote(form.getValues("insuranceType") || "Cotação Etapas", step, "cotacao_progress");
                                  localStorage.removeItem("cotacao_progress");
                                  form.reset({
                                    name: "",
                                    email: "",
                                    phone: "",
                                    insuranceType: "",
                                    message: "",
                                  });
                                  setStep(1);
                                  toast.success("Progresso limpo com sucesso!");
                                }}

                                className="underline hover:text-slate-600 transition-colors"
                              >
                                Limpar dados salvos
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </form>
                  </Form>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Carrossel de seguros — atalho por categoria */}
        <HeroInsuranceCarousel
          headline="Escolha o seguro que você quer cotar"
          subheadline="Selecione a categoria abaixo e abra a página específica com cobertura, preços e formulário direcionado."
          origem="hero_carrossel_cotacao"
          headingId="hero-carrossel-cotacao-heading"
          as="h2"
          showCtas={false}
        />

        {/* FAQ Section */}
        <section className="py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-3xl font-bold text-center text-slate-900 mb-12">Dúvidas Frequentes</h2>
              <div className="space-y-4">
                {faqs.map((faq, i) => (
                  <div key={i} className="p-6 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                    <h4 className="text-lg font-bold text-slate-900 mb-2">{faq.q}</h4>
                    <p className="text-slate-600 leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
            <HowToSchema
        name='Como pedir cotação de seguro com a Patro Seguros'
        description='Passo a passo para receber cotação personalizada em até 24 horas com comparação entre 16+ seguradoras.'
        totalTime='PT5M'
        estimatedCost='0'
        supply={['CPF ou CNPJ', 'Dados do bem a segurar (CRLV, endereço ou vidas)']}
        tool={['WhatsApp', 'Navegador web']}
        url='https://www.patroseguros.com.br/cotacao'
        steps={[
          { name: 'Escolha o tipo de seguro', text: 'Selecione no formulário o produto desejado: auto, residencial, vida, saúde, empresarial, galpão, agro ou outro.' },
          { name: 'Preencha seus dados básicos', text: 'Informe nome, telefone, e-mail e cidade. A Patro Seguros protege seus dados conforme LGPD.' },
          { name: 'Detalhe o objeto do seguro', text: 'Envie CRLV (auto), endereço e valor de reconstrução (residencial), lista de vidas (saúde), ou CNPJ + memorial (empresarial).' },
          { name: 'Receba a comparação', text: 'Em até 24 horas úteis, um consultor envia por WhatsApp/e-mail as cotações comparadas entre 16+ seguradoras com destaque para o melhor custo-benefício.' },
          { name: 'Aceite e emita a apólice', text: 'Após aprovação, a apólice em PDF é emitida em até 48 horas úteis e enviada por e-mail. Pagamento via boleto, cartão ou débito recorrente.' }
        ]}
      />
      </main>
      <Footer />
    </Fragment>
  );
};

export default Cotacao;
