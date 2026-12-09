import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = "https://www.nuvixhub.com.br";
  return ["/", "/planos", "/emissao-fiscal", "/privacidade", "/termos"].map((path) => ({
    url: new URL(path, origin).href,
  }));
}
