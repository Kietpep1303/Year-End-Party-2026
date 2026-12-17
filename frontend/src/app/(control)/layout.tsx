import { ControlFrame } from "./_components/control-frame";

// Every page of the control panel (/control...): the top bar, then the page.
export default function ControlLayout({ children }: LayoutProps<"/">) {
  return <ControlFrame>{children}</ControlFrame>;
}
