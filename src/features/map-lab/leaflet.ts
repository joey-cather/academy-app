import type { MapPoint } from './route';

type PathOptions = {
  color?: string;
  weight?: number;
  dashArray?: string;
  opacity?: number;
  fillColor?: string;
  fillOpacity?: number;
  radius?: number;
};

export type MapView = {
  setView(center: MapPoint, zoom: number): MapView;
  on(
    event: 'click',
    listener: (event: { latlng: { lat: number; lng: number } }) => void
  ): MapView;
  fitBounds(
    points: MapPoint[],
    options: { padding: [number, number]; maxZoom: number; animate: boolean }
  ): void;
  remove(): void;
};

export type MapLayers = {
  addTo(map: MapView): MapLayers;
  clearLayers(): void;
};

type MapMarker = {
  addTo(layers: MapLayers): MapMarker;
  bindTooltip(
    label: string,
    options: { permanent: boolean; direction: 'top' }
  ): MapMarker;
  setLatLng(point: MapPoint): void;
};

export type Leaflet = {
  map(node: HTMLElement, options: { scrollWheelZoom: boolean }): MapView;
  layerGroup(): MapLayers;
  tileLayer(
    url: string,
    options: { attribution: string; maxZoom: number }
  ): {
    addTo(map: MapView): void;
  };
  circleMarker(point: MapPoint, options: PathOptions): MapMarker;
  polyline(
    points: MapPoint[],
    options: PathOptions
  ): {
    addTo(layers: MapLayers): void;
  };
};
