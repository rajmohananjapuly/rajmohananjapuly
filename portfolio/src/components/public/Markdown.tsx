import ReactMarkdown from "react-markdown";
export function Markdown({ children, className = "" }: { children: string; className?: string }) {
  return <div className={`prose-film ${className}`}><ReactMarkdown skipHtml components={{ a: ({ href, children }) => <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel="noopener">{children}</a> }}>{children}</ReactMarkdown></div>;
}
