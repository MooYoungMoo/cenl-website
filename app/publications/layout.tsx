import { PublicationsNavigation } from "@/components/publications-navigation";

export default function PublicationsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <PublicationsNavigation />
      {children}
    </>
  );
}
