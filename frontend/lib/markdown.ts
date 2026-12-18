// Helpers that tidy up text returned by the AI before it is rendered with
// react-markdown (remark-math + rehype-katex).

// Normalize mathematical expressions returned by the AI.
export function formatMathContent(content: string) {
  // Convert standard LaTeX display delimiters: \[ ... \]
  const standardMath = content.replace(
    /\\\[\s*([\s\S]*?)\s*\\\]/g,
    (_, formula) => `\n$$\n${formula.trim()}\n$$\n`
  );

  // Convert standalone square-bracket equations: [ ... ]
  return standardMath.replace(
    /^[ \t]*\[\s*([\s\S]*?)\s*\][ \t]*$/gm,
    (match, formula) => {
      const trimmed = formula.trim();

      const looksLikeMath =
        /\\[a-zA-Z]+|[\^_=]|[+\-*\/]/.test(trimmed);

      return looksLikeMath
        ? `\n$$\n${trimmed}\n$$\n`
        : match;
    }
  );
}

// Clean up long generated resources (lesson plans, worksheets, ...).
export function cleanGeneratedContent(generatedContent: string) {
  return generatedContent
  // Correct escaped Markdown characters
  .replace(/\\([#*_`~])/g, "$1")
  // Correct escaped mathematical delimiters
  .replace(/\\\\\[/g, "$$")
  .replace(/\\\\\]/g, "$$")
  .replace(/\\\[/g, "$$")
  .replace(/\\\]/g, "$$")
  .replace(/\\\\\(/g, "$")
  .replace(/\\\\\)/g, "$")
  .replace(/\\\(/g, "$")
  .replace(/\\\)/g, "$")
  // Convert HTML line breaks into readable spacing
  .replace(/<br\s*\/?>/gi, " ");
}
