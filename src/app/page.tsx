import Link from "next/link";
import {
  ArrowRight, BarChart3, CalendarDays, Check, ChevronDown, FolderOpen,
  Palette, PlayCircle, Rocket, Sparkles, TrendingUp, Upload, Users,
} from "lucide-react";
import { PLANS } from "@/lib/plans";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/**
 * ─── LANDING PAGE COMERCIAL DO SAAS ─────────────────────────────────────────
 * Servida apenas no domínio raiz (hosts de tenant são reescritos pelo
 * middleware para /t/[tenant]). Copy fornecida pelo negócio — não alterar.
 */

const DEMO_HOST = `//aceleramotors.${process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000"}`;

export default function LandingPage() {
  return (
    <div className="relative overflow-x-clip">
      <Header />
      <main>
        <Hero />
        <Dor />
        <Solucao />
        <Diferencial />
        <ComoFunciona />
        <ProvaSocial />
        <Precos />
        <Faq />
        <CtaFinal />
      </main>
      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <Rocket className="size-5 text-primary" />
          <span className="font-display text-lg font-bold tracking-tight">Mentora</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <a href="#diferencial" className="transition-colors hover:text-foreground">O diferencial</a>
          <a href="#como-funciona" className="transition-colors hover:text-foreground">Como funciona</a>
          <a href="#precos" className="transition-colors hover:text-foreground">Preços</a>
          <a href="#faq" className="transition-colors hover:text-foreground">FAQ</a>
        </nav>
        <div className="flex items-center gap-3">
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link href="/login">Entrar</Link>
          </Button>
          <Button asChild>
            <a href="#precos">Começar agora</a>
          </Button>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative">
      <div className="pointer-events-none absolute inset-0 grid-fade" />
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[56rem] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{ background: "var(--primary)" }}
      />
      <div className="relative mx-auto max-w-6xl px-4 pb-24 pt-20 text-center sm:px-6 sm:pt-28">
        <div className="animate-fade-up">
          <Badge variant="warning" className="mb-6 gap-1.5 px-3 py-1">
            <Sparkles className="size-3.5" /> Plataforma white-label para mentorias
          </Badge>
        </div>
        <h1 className="animate-fade-up mx-auto max-w-4xl font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl md:text-7xl [animation-delay:100ms]">
          Sua mentoria com a <span className="text-gradient">sua marca</span>.
          <br />
          Não com a cara de mais uma plataforma.
        </h1>
        <p className="animate-fade-up mx-auto mt-6 max-w-2xl text-balance text-lg text-muted-foreground sm:text-xl [animation-delay:200ms]">
          Aula, agenda e resultado no mesmo lugar — com o seu logo, o seu domínio
          e um painel que mostra, em número, quem realmente executa.
        </p>
        <div className="animate-fade-up mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row [animation-delay:300ms]">
          <Button size="lg" className="w-full text-base sm:w-auto" asChild>
            <a href="#precos">
              Começar agora <ArrowRight className="size-4" />
            </a>
          </Button>
          <Button size="lg" variant="outline" className="w-full text-base sm:w-auto" asChild>
            <a href={DEMO_HOST} target="_blank" rel="noreferrer">
              <PlayCircle className="size-4" /> Ver demonstração
            </a>
          </Button>
        </div>

        {/* Mockup do Painel de Operações */}
        <div className="animate-fade-up relative mx-auto mt-16 max-w-4xl [animation-delay:450ms]">
          <div className="glow-primary rounded-2xl border border-white/10 bg-card p-4 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="size-6 rounded-md bg-primary" />
                <div className="h-3 w-24 rounded bg-white/15" />
              </div>
              <div className="flex gap-1.5">
                <div className="size-2.5 rounded-full bg-white/10" />
                <div className="size-2.5 rounded-full bg-white/10" />
                <div className="size-2.5 rounded-full bg-primary/60" />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              {[
                { label: "Total investido", value: "R$ 545.500" },
                { label: "Retorno acumulado", value: "R$ 646.400" },
                { label: "Lucro realizado", value: "R$ 100.900", accent: true },
                { label: "Margem média", value: "18,5%" },
              ].map((s) => (
                <div
                  key={s.label}
                  className={`rounded-xl border p-4 text-left ${
                    s.accent ? "border-primary/40 bg-primary/10" : "border-white/8 bg-white/[0.03]"
                  }`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {s.label}
                  </p>
                  <p className={`mt-1.5 font-display text-lg font-bold sm:text-xl ${s.accent ? "text-primary" : ""}`}>
                    {s.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex h-32 items-end gap-2 rounded-xl border border-white/8 bg-white/[0.03] p-4 sm:h-40">
              {[28, 42, 36, 58, 66, 82, 74, 96].map((h, i) => (
                <div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-primary/30 to-primary" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Painel de Operações — resultado real dos seus alunos, em tempo real.
          </p>
        </div>
      </div>
    </section>
  );
}

function SectionTitle({
  eyebrow, title, text, id,
}: {
  eyebrow?: string; title: React.ReactNode; text?: string; id?: string;
}) {
  return (
    <div id={id} className="mx-auto max-w-3xl scroll-mt-24 text-center">
      {eyebrow && (
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
      )}
      <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
        {title}
      </h2>
      {text && (
        <p className="mx-auto mt-5 max-w-2xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
          {text}
        </p>
      )}
    </div>
  );
}

function Dor() {
  return (
    <section className="border-t border-white/5 py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionTitle
          title="Sua mentoria é boa. A sua operação é que trava."
          text="Material espalhado em pastas. Links de encontro perdidos no WhatsApp. Gravações que ninguém acha. E nenhum lugar onde o aluno veja o próprio avanço. Toda semana você gasta horas mantendo tudo de pé no manual — tempo que deveria ser seu para vender e mentorar."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: FolderOpen, t: "Material espalhado", d: "PDFs em três nuvens diferentes e ninguém acha nada." },
            { icon: CalendarDays, t: "Links perdidos", d: "O aluno pergunta o link do encontro 10 minutos antes." },
            { icon: PlayCircle, t: "Gravações sumidas", d: "O ao vivo aconteceu — e morreu num link solto." },
            { icon: TrendingUp, t: "Avanço invisível", d: "Nenhum lugar onde o aluno veja o próprio resultado." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="rounded-xl border border-white/8 bg-card p-6">
              <Icon className="mb-4 size-5 text-destructive" />
              <p className="font-semibold">{t}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Solucao() {
  return (
    <section className="border-t border-white/5 py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionTitle
          title="Um ambiente. A sua marca. Tudo no lugar."
          text="Seu aluno entra e encontra aula, material, agenda e resultado num só ambiente — com a sua identidade do começo ao fim. Você libera acesso, publica conteúdo e enxerga quem está executando, sem planilha paralela."
        />
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            { icon: Palette, t: "Identidade de ponta a ponta", d: "Logo, cores, fonte e domínio próprio. O aluno vê a SUA marca — nunca a nossa." },
            { icon: Upload, t: "Conteúdo organizado", d: "Aulas em módulos, materiais com busca e encontros com link automático dentro do evento." },
            { icon: Users, t: "Visão de execução", d: "Quem assiste, quem registra operação e quem sumiu — sem depender de relato." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="rounded-xl border border-white/8 bg-card p-8">
              <div className="mb-5 flex size-11 items-center justify-center rounded-lg bg-primary/12">
                <Icon className="size-5 text-primary" />
              </div>
              <p className="font-display text-lg font-semibold">{t}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Diferencial() {
  return (
    <section className="relative border-t border-white/5 py-24" id="diferencial">
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-[48rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-10 blur-3xl"
        style={{ background: "var(--primary)" }}
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <Badge className="mb-5 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em]">
            O que nenhuma área de membros tem
          </Badge>
          <h2 className="font-display text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            O <span className="text-gradient">Painel de Operações</span>.
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
            Aqui a mentoria deixa de ser &ldquo;curso&rdquo; e vira aceleradora. Seu aluno
            registra cada resultado da própria operação e vê o retorno em número —
            não em sensação. Você vê, sem depender de relato, quem aplica e quem
            parou. E cada resultado real vira a sua próxima prova de venda.
          </p>
        </div>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            { icon: BarChart3, t: "Para o aluno", d: "Total investido, retorno acumulado, margem e evolução vs. linha de base — atualizados a cada operação registrada." },
            { icon: Users, t: "Para você, mentor", d: "Ranking de execução da turma: quem aplica, quem trava e quem sumiu. Dado, não achismo." },
            { icon: Sparkles, t: "Para as suas vendas", d: "Resultados reais e mensuráveis viram prova social — a munição que fecha a próxima turma." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="rounded-xl border border-primary/25 bg-primary/[0.04] p-8">
              <Icon className="mb-4 size-5 text-primary" />
              <p className="font-display text-lg font-semibold">{t}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Configurável por segmento: automotivo registra carro comprado e vendido; consultoria,
          clientes fechados e faturamento; fitness, medidas e evolução. Você define os campos — sem código.
        </p>
      </div>
    </section>
  );
}

function ComoFunciona() {
  const passos = [
    { n: "1", t: "Configure sua marca", d: "Logo, cores e domínio próprio. Em minutos." },
    { n: "2", t: "Publique seu conteúdo", d: "Aulas em módulos, materiais e encontros com link automático." },
    { n: "3", t: "Acompanhe resultados", d: "Veja quem executa e transforme dado em prova social." },
  ];
  return (
    <section className="border-t border-white/5 py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionTitle id="como-funciona" title="No ar em três passos." />
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {passos.map((p) => (
            <div key={p.n} className="relative rounded-xl border border-white/8 bg-card p-8">
              <span className="font-display text-5xl font-bold text-primary/25">{p.n}</span>
              <p className="mt-4 font-display text-lg font-semibold">{p.t}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProvaSocial() {
  const depoimentos = [
    { nome: "R. Sanches", nicho: "Mentoria automotiva", texto: "“Antes eu passava domingo montando planilha de aluno. Hoje abro o painel e sei exatamente quem operou na semana.”" },
    { nome: "C. Andrade", nicho: "Consultoria B2B", texto: "“Meus alunos veem o próprio faturamento subir dentro da plataforma. Renovação de turma nunca foi tão fácil.”" },
    { nome: "F. Lima", nicho: "Acelerador fitness", texto: "“A área com a minha marca mudou a percepção de valor. Parou de parecer curso, virou programa sério.”" },
  ];
  return (
    <section className="border-t border-white/5 py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionTitle title="Mentores que pararam de operar no manual." />
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {depoimentos.map((d) => (
            <figure key={d.nome} className="flex flex-col rounded-xl border border-white/8 bg-card p-8">
              <blockquote className="flex-1 text-sm leading-relaxed text-foreground/90">{d.texto}</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-primary/15 font-display text-sm font-bold text-primary">
                  {d.nome.slice(0, 1)}
                </div>
                <div>
                  <p className="text-sm font-semibold">{d.nome}</p>
                  <p className="text-xs text-muted-foreground">{d.nicho}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function Precos() {
  const ordem = ["starter", "profissional", "aceleradora"] as const;
  return (
    <section className="border-t border-white/5 py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionTitle
          id="precos"
          title="Escolha o tamanho da sua operação."
          text="Comece hoje. Suba de plano quando crescer. 2 meses grátis no plano anual."
        />
        <div className="mt-14 grid items-stretch gap-4 md:grid-cols-3">
          {ordem.map((key) => {
            const plano = PLANS[key];
            const destaque = Boolean(plano.destaque);
            return (
              <div
                key={key}
                className={`relative flex flex-col rounded-2xl border p-8 ${
                  destaque
                    ? "glow-primary border-primary/50 bg-primary/[0.05]"
                    : "border-white/8 bg-card"
                }`}
              >
                {destaque && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 px-4">
                    Mais popular
                  </Badge>
                )}
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  {plano.nome}
                </p>
                <p className="mt-4 font-display text-4xl font-bold tracking-tight">
                  R$ {plano.precoMensal}
                  <span className="text-base font-medium text-muted-foreground">/mês</span>
                </p>
                <ul className="mt-8 flex flex-1 flex-col gap-3">
                  {plano.recursos.map((r) => (
                    <li key={r} className="flex items-start gap-2.5 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span className="text-foreground/85">{r}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  size="lg"
                  variant={destaque ? "default" : "outline"}
                  className="mt-8 w-full"
                  asChild
                >
                  <Link href="/login">Começar agora</Link>
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const faqs = [
    { q: "Preciso saber programar?", a: "Não. Você configura tudo por painel." },
    { q: "Posso usar meu próprio domínio?", a: "Sim, a partir do plano Profissional." },
    { q: "Serve para qualquer segmento?", a: "Sim. O Painel de Operações se adapta ao que o seu nicho precisa registrar." },
    { q: "E se eu quiser migrar meus alunos?", a: "A liberação de acesso é automática e em massa." },
  ];
  return (
    <section className="border-t border-white/5 py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionTitle id="faq" title="Perguntas frequentes" />
        <div className="mt-12 flex flex-col gap-3">
          {faqs.map((f) => (
            <details
              key={f.q}
              className="group rounded-xl border border-white/8 bg-card px-6 py-4 open:border-primary/30"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <p className="pt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaFinal() {
  return (
    <section className="relative border-t border-white/5 py-28">
      <div className="pointer-events-none absolute inset-0 grid-fade" />
      <div
        className="pointer-events-none absolute bottom-0 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{ background: "var(--primary)" }}
      />
      <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
        <h2 className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
          Sua mentoria merece parecer o que ela é:{" "}
          <span className="text-gradient">um programa sério.</span>
        </h2>
        <Button size="lg" className="mt-10 h-12 px-10 text-base" asChild>
          <a href="#precos">
            Criar minha plataforma agora <ArrowRight className="size-4" />
          </a>
        </Button>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/5 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <Rocket className="size-4 text-primary" />
          <span className="font-display font-bold text-foreground">Mentora</span>
        </div>
        <p>© {new Date().getFullYear()} Mentora. Todos os direitos reservados.</p>
        <div className="flex gap-6">
          <a href="#precos" className="transition-colors hover:text-foreground">Preços</a>
          <a href="#faq" className="transition-colors hover:text-foreground">FAQ</a>
          <Link href="/login" className="transition-colors hover:text-foreground">Entrar</Link>
        </div>
      </div>
    </footer>
  );
}
