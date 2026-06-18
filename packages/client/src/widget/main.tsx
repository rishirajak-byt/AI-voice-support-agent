/**
 * Standalone widget entry point.
 * Builds to dist/widget.js — embed on any page with:
 *
 *   <script
 *     src="https://your-domain.com/widget.js"
 *     data-color="#2563eb"
 *     data-position="bottom-right"
 *     data-ws-url="wss://your-server.com/ws">
 *   </script>
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { VoiceWidget } from '../components/widget/VoiceWidget';
import '../index.css';

function mount() {
  const script = document.currentScript as HTMLScriptElement | null;
  const color = script?.getAttribute('data-color') ?? '#2563eb';
  const position = (script?.getAttribute('data-position') ?? 'bottom-right') as 'bottom-right' | 'bottom-left';

  const container = document.createElement('div');
  container.id = 'voice-agent-widget-root';
  document.body.appendChild(container);

  createRoot(container).render(
    <StrictMode>
      <VoiceWidget primaryColor={color} position={position} />
    </StrictMode>,
  );
}

mount();
