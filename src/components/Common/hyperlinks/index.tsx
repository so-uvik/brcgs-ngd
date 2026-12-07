import { Link } from "react-router-dom";

// shortcut: stand-in for the repo's LinkText.
export function LinkText({ text, link }: { text: string; link: string }) {
  return (
    <Link to={link} className="font-medium underline underline-offset-4">
      {text}
    </Link>
  );
}
