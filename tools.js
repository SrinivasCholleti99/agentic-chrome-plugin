// 1. Tool Schemas (sent to the LLM so it knows what it can call)
const TOOL_SCHEMAS = [
  {
    name: "generate_fibonacci",
    description: "Generates the first n numbers of the Fibonacci sequence starting from 0 and 1.",
    parameters: {
      type: "OBJECT",
      properties: {
        n: {
          type: "INTEGER",
          description: "How many Fibonacci numbers to generate (integer between 1 and 50)."
        }
      },
      required: ["n"]
    }
  },
  {
    name: "compute_exponentials",
    description: "Computes the exponential value (e^x) for each number in an array.",
    parameters: {
      type: "OBJECT",
      properties: {
        numbers: {
          type: "ARRAY",
          items: { type: "NUMBER" },
          description: "An array of numbers to apply Math.exp(x) to."
        }
      },
      required: ["numbers"]
    }
  },
  {
    name: "sum_numbers",
    description: "Calculates the exact sum of all numbers in an array.",
    parameters: {
      type: "OBJECT",
      properties: {
        numbers: {
          type: "ARRAY",
          items: { type: "NUMBER" },
          description: "A non-empty array of numbers to add together."
        }
      },
      required: ["numbers"]
    }
  }
];

// 2. Tool Implementations with Helpful Error Messages
const TOOL_FUNCTIONS = {
  generate_fibonacci({ n }) {
    if (!Number.isInteger(n) || n < 1 || n > 50) {
      return {
        error: "Invalid argument 'n'. Please provide an integer between 1 and 50 (e.g., n = 6)."
      };
    }
    const seq = [0, 1];
    while (seq.length < n) {
      seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
    }
    return { result: seq.slice(0, n) };
  },

  compute_exponentials({ numbers }) {
    if (!Array.isArray(numbers) || numbers.length === 0) {
      return {
        error: "Invalid argument 'numbers'. Provide a non-empty array of numbers, e.g., [0, 1, 1, 2]."
      };
    }
    if (numbers.some((x) => typeof x !== "number" || !Number.isFinite(x))) {
      return {
        error: "All elements in 'numbers' must be valid finite numbers."
      };
    }
    return { result: numbers.map((x) => Number(Math.exp(x).toFixed(6))) };
  },

  sum_numbers({ numbers }) {
    if (!Array.isArray(numbers) || numbers.length === 0) {
      return {
        error: "Invalid argument 'numbers'. Provide a non-empty array of numbers to sum."
      };
    }
    if (numbers.some((x) => typeof x !== "number" || !Number.isFinite(x))) {
      return {
        error: "All elements in 'numbers' must be valid finite numbers."
      };
    }
    const total = numbers.reduce((acc, val) => acc + val, 0);
    return { result: Number(total.toFixed(6)) };
  }
};

// 3. Safe Dispatcher
function executeTool(name, args) {
  const fn = TOOL_FUNCTIONS[name];
  if (!fn) {
    return {
      error: `Unknown tool '${name}'. Available tools: ${Object.keys(TOOL_FUNCTIONS).join(", ")}.`
    };
  }
  try {
    return fn(args || {});
  } catch (err) {
    return {
      error: `Tool '${name}' failed: ${err.message}. Check your arguments and try again.`
    };
  }
}