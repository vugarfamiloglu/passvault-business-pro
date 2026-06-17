import { GeneratorPanel } from '@/components/GeneratorPanel';

export default function GeneratorPage() {
  return (
    <>
      <div className="page-head">
        <h2 className="page-h">Password generator</h2>
        <p className="page-sub">Cryptographically strong passwords with a recipe you control. Nothing is stored until you save it to the vault.</p>
      </div>
      <GeneratorPanel />
    </>
  );
}
