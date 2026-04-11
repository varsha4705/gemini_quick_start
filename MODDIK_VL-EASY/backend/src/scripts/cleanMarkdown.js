import fs from "fs/promises";
import { globSync } from "glob";

const files = globSync("../frontend/src/**/*.{css,html,js,tsx}", { 
  nodir: true, 
  ignore: "node_modules/**" 
});

async function cleanFiles() {
  for (const file of files) {
    let content = await fs.readFile(file, "utf-8");
    let changed = false;
    
    if (content.startsWith("```typescript\n")) {
      content = content.replace("```typescript\n", "");
      changed = true;
    } else if (content.startsWith("```tsx\n")) {
      content = content.replace("```tsx\n", "");
      changed = true;
    } else if (content.startsWith("```javascript\n")) {
      content = content.replace("```javascript\n", "");
      changed = true;
    }
    
    if (content.endsWith("\n```\n")) {
      content = content.slice(0, -5) + "\n";
      changed = true;
    } else if (content.endsWith("\n```")) {
      content = content.slice(0, -4);
      changed = true;
    } else if (content.endsWith("```")) {
      content = content.slice(0, -3);
      changed = true;
    }

    if (changed) {
      await fs.writeFile(file, content);
      console.log(`Cleaned: ${file}`);
    }
  }
}

cleanFiles();
