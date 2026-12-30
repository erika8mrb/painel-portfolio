const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY_AVISO");
const WEBHOOK_SECRET = Deno.env.get("WEBHOOK_SECRET");
const DESTINO = "erika333ugc@gmail.com";

const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!
  );

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== WEBHOOK_SECRET) {
    return new Response("não autorizado", { status: 401 });
  }

  const { record: lead } = await req.json();
  if (!lead) return new Response("sem registro", { status: 400 });

  const origem = lead.source === "modal" ? "Modal de interesse" : "Formulário de contato";
  const quando = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const linha = (rotulo: string, valor: string | null) =>
    `<p><strong>${rotulo}:</strong> ${valor ? escapar(valor) : "—"}</p>`;

  const html = `
    <h2>Novo contato pelo site</h2>
    ${linha("Nome", lead.name)}
    ${linha("E-mail", lead.email)}
    ${linha("Telefone", lead.phone)}
    ${linha("Mensagem", lead.message)}
    ${linha("Origem", origem)}
    ${linha("Quando", quando)}
  `;

  const resposta = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Site Erika Barreiros <onboarding@resend.dev>",
      to: [DESTINO],
      reply_to: lead.email || undefined,
      subject: `Novo contato: ${lead.name || "sem nome"}`,
      html,
    }),
  });

  if (!resposta.ok) {
    console.error("Falha ao enviar e-mail:", await resposta.text());
    return new Response("falha no envio", { status: 500 });
  }

  return new Response("ok");
});
