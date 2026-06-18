import { VoiceWidget } from '../components/widget/VoiceWidget';

export function WidgetPage() {
  const params = new URLSearchParams(window.location.search);
  const color = params.get('color') ?? '#2563eb';
  const position = (params.get('position') ?? 'bottom-right') as 'bottom-right' | 'bottom-left';

  return (
    <div className="w-full h-screen bg-transparent">
      <VoiceWidget primaryColor={color} position={position} />
    </div>
  );
}
