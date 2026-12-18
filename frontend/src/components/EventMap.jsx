import { useEffect, useRef, useState } from 'react';

function fallbackPosition(event, index) {
  if (!event.coordinates) return { left: `${24 + (index % 4) * 18}%`, top: `${25 + (index % 3) * 22}%` };
  const [longitude, latitude] = event.coordinates.map(Number);
  const left = Math.max(12, Math.min(88, 50 + (longitude - 37.6176) * 110));
  const top = Math.max(12, Math.min(82, 50 - (latitude - 55.7558) * 170));
  return { left: `${left}%`, top: `${top}%` };
}

function FallbackMap({ events, selectedEventId, onSelect, hasKey, onRetry }) {
  return (
    <div className="event-map__fallback" aria-label="Схема расположения площадок в Москве">
      <div className="event-map__river" aria-hidden="true" />
      <span className="event-map__city">МОСКВА</span>
      {events.map((event, index) => (
        <button
          className={`event-map__marker ${selectedEventId === event.id ? 'active' : ''}`}
          style={fallbackPosition(event, index)}
          type="button"
          key={event.id}
          onClick={() => onSelect(event.id)}
          aria-label={`${event.title}, ${event.venue}`}
        >
          <span />
          <strong>{event.venue}</strong>
        </button>
      ))}
      <div className="event-map__notice">
        <p>{hasKey ? 'Яндекс Карты не загрузились. В ограничении HTTP Referer укажите localhost без протокола и порта.' : 'Добавьте VITE_YANDEX_MAPS_API_KEY, чтобы загрузить интерактивную карту.'}</p>
        {hasKey && <button type="button" onClick={onRetry}>Повторить</button>}
      </div>
    </div>
  );
}

export default function EventMap({ events, selectedEventId, onSelect, theme }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const apiKey = import.meta.env.VITE_YANDEX_MAPS_API_KEY;

  useEffect(() => {
    if (!apiKey || !containerRef.current) return undefined;

    let cancelled = false;
    let script = document.querySelector('script[data-musnews-yandex-map]');

    const initializeMap = async () => {
      try {
        await window.ymaps3.ready;
        if (cancelled || !containerRef.current) return;

        const { YMap, YMapDefaultSchemeLayer, YMapDefaultFeaturesLayer, YMapMarker } = window.ymaps3;
        const map = new YMap(containerRef.current, {
          location: { center: [37.6176, 55.7558], zoom: 11 },
          theme,
        });
        map.addChild(new YMapDefaultSchemeLayer({ theme }));
        map.addChild(new YMapDefaultFeaturesLayer({ zIndex: 1800 }));

        events.forEach((event) => {
          const markerElement = document.createElement('button');
          markerElement.type = 'button';
          markerElement.className = `event-map__yandex-marker${selectedEventId === event.id ? ' active' : ''}`;
          const pin = document.createElement('span');
          const label = document.createElement('strong');
          label.textContent = event.venue;
          markerElement.append(pin, label);
          markerElement.addEventListener('click', () => onSelect(event.id));
          map.addChild(new YMapMarker({ coordinates: event.coordinates }, markerElement));
        });

        mapRef.current = map;
        setMapReady(true);
      } catch (error) {
        console.error('Yandex Maps initialization failed', error);
        setMapFailed(true);
      }
    };

    if (window.ymaps3) {
      initializeMap();
    } else if (script) {
      script.addEventListener('load', initializeMap, { once: true });
      script.addEventListener('error', () => setMapFailed(true), { once: true });
    } else {
      script = document.createElement('script');
      script.dataset.musnewsYandexMap = 'true';
      script.src = `https://api-maps.yandex.ru/v3/?apikey=${encodeURIComponent(apiKey)}&lang=ru_RU`;
      script.async = true;
      script.addEventListener('load', initializeMap, { once: true });
      script.addEventListener('error', () => setMapFailed(true), { once: true });
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.destroy();
        mapRef.current = null;
      }
    };
  }, [apiKey, attempt, events, onSelect, selectedEventId, theme]);

  if (!apiKey || mapFailed) {
    return <FallbackMap events={events} selectedEventId={selectedEventId} onSelect={onSelect} hasKey={Boolean(apiKey)} onRetry={() => { setMapFailed(false); setAttempt((value) => value + 1); }} />;
  }

  return (
    <div className="event-map">
      {!mapReady && <div className="event-map__loading">Загружаем карту…</div>}
      <div className="event-map__canvas" ref={containerRef} />
    </div>
  );
}
