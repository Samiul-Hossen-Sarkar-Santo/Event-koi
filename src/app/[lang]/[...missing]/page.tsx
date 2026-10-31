import { notFound } from "next/navigation";

/** Any unknown URL renders the translated not-found page of this language. */
export default function MissingPage() {
  notFound();
}
