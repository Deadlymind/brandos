import { Editor } from "@/editor/Editor";
import { pageMetadata } from "../product";

export const metadata = pageMetadata("/editor/", "Editor", "Set the mark, clear space, colours, typefaces and voice of a brand, and save the guide as a PDF or everything as a kit.");
export default function Page() {
  return <Editor />;
}
