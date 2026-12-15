import { Component, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls, RoundedBox } from "@react-three/drei";
import { ArrowUpRight, RotateCcw, Move, PiggyBank, BedDouble, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";

const choices = [
  { name: "Finanças", to: "/financas", icon: PiggyBank, text: "Mais clareza para o seu dinheiro.", color: "#12644e" },
  { name: "Hospedagem", to: "/hospedagem", icon: BedDouble, text: "Mais organização para receber bem.", color: "#6b8277" },
  { name: "Restaurante", to: "/restaurante", icon: UtensilsCrossed, text: "Mais controle para a sua operação.", color: "#2cb574" },
] as const;

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? <div className="flex h-full items-center justify-center px-8 text-center text-sm text-muted-foreground">Explore as soluções pelos botões abaixo. O 3D não está disponível neste dispositivo.</div> : this.props.children; }
}

function Ready({ onReady }: { onReady: () => void }) {
  const sent = useRef(false);
  useFrame(() => { if (!sent.current) { sent.current = true; onReady(); } });
  return null;
}

function Sculpture({ selected, onSelect }: { selected: number; onSelect: (index: number) => void }) {
  return <group rotation={[0, -0.28, 0]}>
    {choices.map((choice, index) => <group key={choice.name} position={[(index - 1) * 1.28, (index - 1) * 0.6, 0]}>
      <RoundedBox args={[1.15, 1.65, 0.32]} radius={0.12} smoothness={4} onClick={(event) => { event.stopPropagation(); onSelect(index); }}>
        <meshStandardMaterial color={choice.color} roughness={0.28} metalness={0.18} emissive={choice.color} emissiveIntensity={selected === index ? 0.17 : 0} />
      </RoundedBox>
      <group position={[0, 0, 0.19]}>
        <mesh position={[-0.32, 0.53, 0]}><circleGeometry args={[0.065, 20]} /><meshBasicMaterial color="#d5efdf" /></mesh>
        <RoundedBox args={[0.5, 0.055, 0.035]} radius={0.02} position={[0.08, 0.53, 0]}><meshStandardMaterial color="#e8f4ed" /></RoundedBox>
        {index === 0 ? [0.27, 0.42, 0.61, 0.5].map((height, bar) => <RoundedBox key={bar} args={[0.13, height, 0.075]} radius={0.03} position={[-0.3 + bar * 0.2, -0.2 + height / 2, 0]}><meshStandardMaterial color="#d6efdf" roughness={0.45} /></RoundedBox>) : index === 1 ? Array.from({ length: 9 }, (_, cell) => <RoundedBox key={cell} args={[0.17, 0.17, 0.045]} radius={0.025} position={[-0.24 + (cell % 3) * 0.24, 0.26 - Math.floor(cell / 3) * 0.24, 0]}><meshStandardMaterial color={cell === 4 ? "#2cb574" : "#e8f0ea"} /></RoundedBox>) : [0, 1, 2].map(row => <group key={row} position={[0, 0.25 - row * 0.23, 0]}><mesh position={[-0.28, 0, 0]}><circleGeometry args={[0.055, 20]} /><meshBasicMaterial color="#e7f6eb" /></mesh><RoundedBox args={[0.4, 0.075, 0.045]} radius={0.03} position={[0.06, 0, 0]}><meshStandardMaterial color="#e7f6eb" /></RoundedBox></group>)}
        <RoundedBox args={[0.7, 0.055, 0.035]} radius={0.02} position={[0, -0.48, 0]}><meshStandardMaterial color="#c2ddcd" /></RoundedBox>
        <RoundedBox args={[0.43, 0.035, 0.035]} radius={0.015} position={[-0.13, -0.6, 0]}><meshStandardMaterial color="#c2ddcd" /></RoundedBox>
      </group>
      {selected === index && <mesh position={[0, -1.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.25, 0.31, 48]} /><meshBasicMaterial color="#2cb574" side={2} /></mesh>}
    </group>)}
  </group>;
}

export default function HomeExperience() {
  const [selected, setSelected] = useState(0);
  const [reset, setReset] = useState(0);
  const [ready, setReady] = useState(false);
  const choice = choices[selected] ?? choices[0];
  return <div className="relative mt-8 min-w-0 rounded-3xl border border-border bg-background/80 p-4 lg:mt-0" data-testid="home-3d" data-scene-ready={ready ? "true" : "false"}>
    <div className="flex items-center justify-between gap-2 px-2"><span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Explore a Contiva</span><Button variant="ghost" size="icon" aria-label="Restaurar posição do 3D" onClick={() => setReset(value => value + 1)}><RotateCcw size={16} /></Button></div>
    <div className="h-[290px] cursor-grab active:cursor-grabbing sm:h-[350px]" role="img" aria-label="Cena 3D interativa das três soluções Contiva. Arraste para girar; use os botões abaixo para selecionar.">
      <SceneBoundary><Canvas key={reset} frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 1.1, 6.8], fov: 38 }} gl={{ antialias: true, alpha: true }} fallback={<p className="p-8 text-sm text-muted-foreground">Escolha sua solução abaixo.</p>}>
        <ambientLight intensity={0.8} /><directionalLight position={[3, 5, 5]} intensity={2} />
        <Environment resolution={64}><Lightformer intensity={3} position={[0, 5, 3]} scale={[8, 8, 1]} /><Lightformer intensity={2} position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[5, 5, 1]} /></Environment>
        <Sculpture selected={selected} onSelect={setSelected} />
        <OrbitControls makeDefault enableZoom={false} enablePan={false} enableDamping={false} minPolarAngle={Math.PI / 3} maxPolarAngle={Math.PI / 1.8} minAzimuthAngle={-Math.PI / 3} maxAzimuthAngle={Math.PI / 3} />
        <Ready onReady={() => setReady(true)} />
      </Canvas></SceneBoundary>
    </div>
    <p className="mb-5 flex items-center justify-center gap-2 text-xs text-muted-foreground"><Move size={13} />Arraste para girar · toque nas peças para explorar</p>
    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Selecionar solução no 3D">{choices.map((item, index) => <Button key={item.name} variant={selected === index ? "default" : "outline"} aria-pressed={selected === index} className="min-w-0 gap-1 px-1 text-[11px] sm:gap-2 sm:text-xs" onClick={() => setSelected(index)}><item.icon size={14} className="shrink-0" />{item.name}</Button>)}</div>
    <div className="mt-4 flex min-h-16 items-center justify-between gap-3 rounded-xl bg-secondary p-3"><p className="text-xs leading-relaxed text-muted-foreground">{choice.text}</p><Link to={choice.to} aria-label={`Conhecer ${choice.name}`} className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">Conhecer<ArrowUpRight size={14} /></Link></div>
  </div>;
}