const MODEL = "gemini-3.8-flash";
const MAX_STEPS = 8;

const logEl = document.getElementById("log");
const runBtn = document.getElementById("runBtn");

function addLog(label, text, className = "") {
  const div = document.createElement("div");
  div.className = `step ${className}`;
  div.textContent = `${label}\n${text}`;
  logEl.appendChild(div);
}

async function callLLM(apiKey, contents) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [
          {
            text: "You are a precise math agent. Always use the provided tools to compute sequences, exponentials, and sums instead of calculating them in your head. After receiving all tool results, give a clear final answer."
          }
        ]
      },
      contents,
      tools: [{ functionDeclarations: TOOL_SCHEMAS }]
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`API error (${response.status}): ${errText}`);
  }
  return response.json();
}

async function runAgent() {
  const apiKey = document.getElementById("apiKey").value.trim();
  const prompt = document.getElementById("prompt").value.trim();

  if (!apiKey) {
    addLog("Error", "Please paste your Gemini API key first.", "error");
    return;
  }

  logEl.innerHTML = "";
  runBtn.disabled = true;

  // Conversation history carried across every iteration
  const contents = [{ role: "user", parts: [{ text: prompt }] }];

  try {
    for (let step = 1; step <= MAX_STEPS; step++) {
      const data = await callLLM(apiKey, contents);
      const modelContent = data.candidates?.[0]?.content;

      if (!modelContent || !modelContent.parts) {
        addLog("Error", "Empty response from LLM.", "error");
        break;
      }

      // 1. Append the LLM's response (reasoning / tool call) to history
      contents.push(modelContent);

      // 2. Check if the LLM requested any tool calls
      const functionCalls = modelContent.parts.filter((p) => p.functionCall);
      const textParts = modelContent.parts.filter((p) => p.text);

      // If no tool calls, we have the final answer
      if (functionCalls.length === 0) {
        addLog(`Final Answer (Step ${step})`, textParts.map((p) => p.text).join("\n"), "final");
        break;
      }

      // 3. Execute each requested tool and collect results
      const responseParts = [];
      for (const part of functionCalls) {
        const { name, args } = part.functionCall;
        addLog(`Step ${step} • Tool Call`, `${name}(${JSON.stringify(args)})`, "tool");

        const toolOutput = executeTool(name, args);
        addLog(`Step ${step} • Tool Result`, JSON.stringify(toolOutput), toolOutput.error ? "error" : "result");

        responseParts.push({
          functionResponse: {
            name,
            response: toolOutput
          }
        });
      }

      // 4. Feed tool results back into the conversation history for the next loop
      contents.push({
        role: "user",
        parts: responseParts
      });
    }
  } catch (err) {
    addLog("Agent Error", err.message, "error");
  } finally {
    runBtn.disabled = false;
  }
}

runBtn.addEventListener("click", runAgent);