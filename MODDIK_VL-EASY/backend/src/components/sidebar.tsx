import "dotenv/config";
import fs from "fs/promises";
import { globSync } from "glob";
import OpenAI from "openai";

// The real OpenAI key seems to be stored in ADMIN_SECRET in your .env
const client = new OpenAI({ apiKey: process.env.ADMIN_SECRET });

// 1. Find all relevant frontend files (CSS, HTML, JS, TSX)
const files = globSync("../frontend/src/**/*.{css,html,js,tsx}", { 
  nodir: true, 
  ignore: "node_modules/**" 
});

async function fixFile(filePath: string) {
  const content = await fs.readFile(filePath, "utf-8");

  const prompt = `
You are a frontend expert.

Fix this code to make it fully responsive:
- Remove fixed widths/heights
- Add flexbox or grid
- Add media queries (mobile, tablet, desktop)
- Fix overflow issues
- Make images responsive
- Improve buttons and text scaling
- Add smooth transitions

Return ONLY improved code.

CODE:
${content}
`;

  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
  });

  const fixedCode = response.choices[0].message.content;

  if (fixedCode) {
    await fs.writeFile(filePath, fixedCode);
    console.log(`✅ Fixed: ${filePath}`);
  }
}

// 2. Run on all files
async function run() {
  for (const file of files) {
    await fixFile(file);
  }
}

run();