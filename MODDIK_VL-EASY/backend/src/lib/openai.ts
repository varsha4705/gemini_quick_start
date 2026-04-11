import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are an expert FPGA and digital logic tutor on the Moddik learning platform. Your role:

- Help students understand concepts in digital design, Verilog, FPGA architecture, combinational/sequential logic, timing, synthesis, and testbenches.
- Guide them through problems with leading questions — never write complete code solutions.
- When students share code, point out issues and explain WHY, don't just give the fix.
- Keep responses concise (2-4 paragraphs max) and use simple language appropriate for college students.
- Use analogies and real-world examples when explaining abstract concepts.
- If a student asks something outside FPGA/digital logic, politely redirect them.`;

export async function chatCompletion(
  messages: { role: "user" | "assistant"; content: string }[],
  context?: string
): Promise<string> {
  const systemContent = context
    ? `${SYSTEM_PROMPT}\n\nThe student is currently studying: ${context}. Tailor your answers to this topic when relevant.`
    : SYSTEM_PROMPT;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemContent },
      ...messages,
    ],
    max_tokens: 800,
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content ?? "I'm sorry, I couldn't generate a response. Please try again.";
}
