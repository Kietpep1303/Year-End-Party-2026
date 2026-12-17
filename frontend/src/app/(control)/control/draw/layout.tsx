import { DrawSection } from "./_components/draw-section";

// /control/draw...: the draw's pages, sub-pages of Scene 04, under their own bar.
export default function DrawLayout({ children }: LayoutProps<"/control/draw">) {
  return <DrawSection>{children}</DrawSection>;
}
