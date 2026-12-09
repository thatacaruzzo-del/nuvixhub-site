const whatsapp = (texto: string) => `https://wa.me/5511947460614?text=${encodeURIComponent(texto)}`;

export const plans = [
  { name: "Essencial", price: "R$ 147,90", fiscal: "Até 50 notas fiscais por mês" },
  { name: "Plus", price: "R$ 190,00", fiscal: "Emissão fiscal conforme condições contratuais do plano" },
] as const;

export default function PlanCards() {
  return (
    <div className="prices">
      <div className="price">
        <h3>{plans[0].name}</h3>
        <div className="amount">{plans[0].price} <small>/mês</small></div>
        <p>✓ Acesso às funcionalidades da plataforma</p>
        <p>✓ {plans[0].fiscal}</p>
        <a className="btn outline" href={whatsapp("Olá! Tenho interesse no plano Essencial da Nuvix Hub.")}>Conhecer o Essencial</a>
      </div>
      <div className="price popular">
        <h3>{plans[1].name}</h3>
        <div className="amount">{plans[1].price} <small>/mês</small></div>
        <p>✓ Acesso às mesmas funcionalidades</p>
        <p>✓ {plans[1].fiscal}</p>
        <a className="btn" href={whatsapp("Olá! Tenho interesse no plano Plus da Nuvix Hub.")}>Conhecer o Plus</a>
      </div>
    </div>
  );
}
