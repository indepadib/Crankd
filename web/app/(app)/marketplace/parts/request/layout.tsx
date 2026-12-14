import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
    title: "Demander un devis de pièce auto | VROOQ",
    description: "Déposez une demande de pièce auprès de vendeurs au Maroc.",
    robots: { index: false, follow: true },
};

export default function PartRequestLayout({ children }: { children: ReactNode }) {
    return children;
}
