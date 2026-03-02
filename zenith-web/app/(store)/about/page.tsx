import { Card, CardContent } from "@/components/ui/card";
import { Globe, Truck, ShieldCheck, Headphones } from "lucide-react";

const features = [
  {
    icon: Globe,
    title: "Global Marketplace",
    desc: "Access quality products from trusted sellers around the world.",
  },
  {
    icon: Truck,
    title: "Fast Shipping",
    desc: "Reliable cross-border logistics with real-time tracking.",
  },
  {
    icon: ShieldCheck,
    title: "Buyer Protection",
    desc: "Secure payments and full refund guarantee on eligible orders.",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    desc: "Our support team is always here to help you.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">About Zenith</h1>
        <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          Zenith is a high-performance cross-border e-commerce platform connecting buyers
          with the best products worldwide. Our mission is to make global shopping simple,
          safe, and affordable for everyone.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-12">
        {features.map((f) => (
          <Card key={f.title}>
            <CardContent className="flex items-start gap-4 p-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{f.desc}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="rounded-xl bg-primary/5 border p-8 text-center">
        <h2 className="text-xl font-semibold mb-2">Our Story</h2>
        <p className="text-muted-foreground leading-relaxed max-w-2xl mx-auto">
          Founded in 2025, Zenith started as a learning project exploring microservice
          architecture with Java 21, Spring Boot 3, and Spring Cloud. It has grown into a
          full-featured e-commerce platform demonstrating real-world patterns like service
          discovery, API gateways, distributed transactions, and event-driven architecture.
        </p>
      </div>
    </div>
  );
}
