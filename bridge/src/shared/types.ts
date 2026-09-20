export type Nullable = number | null;
export type PrinterStatus = 'idle' | 'printing' | 'heating' | 'paused' | 'pausing' | 'completed' | 'cancelled' | 'error' | 'busy' | 'offline' | 'unknown';
export type CommandKind = 'pause' | 'resume' | 'cancel' | 'nozzle' | 'bed' | 'cooling' | 'filtration' | 'light' | 'camera' | 'speed' | 'home' | 'jog';
export type Command = { kind: CommandKind; value?: number | boolean | string; axis?: 'x' | 'y' | 'z'; distance?: number; confirmed?: boolean; jobId?: string | null };
export type Sample = { at: number; nozzle: Nullable; nozzleTarget: Nullable; bed: Nullable; bedTarget: Nullable };
export type JobRecord = { id: string; filename: string; startedAt: number; endedAt: number; duration: Nullable; result: 'completed' | 'cancelled' | 'failed' | 'unknown'; material: string | null; filamentMetres: Nullable; filamentGrams: Nullable; startEstimated: boolean; note: string | null };
export type ModelData = { version: 1; id: string; filename: string; bedBounds?: [number,number,number,number]; layerSource?: 'slicer markers' | 'extrusion heights'; positions: number[]; layers: number[]; layerZ: number[]; totalLayers: number; segmentCount: number; sampled: boolean; material: string | null; nozzleDiameter: Nullable; filamentMetres: Nullable; filamentGrams: Nullable; estimatedSeconds: Nullable; warning: string | null };
export type Telemetry = {
  version: 1; sampledAt: number | null;
  printer: { state: PrinterStatus; error: string | null; firmware: string | null; tvoc: Nullable; light: boolean | null };
  job: { id: string | null; filename: string | null; progress: Nullable; layer: { current: Nullable; total: Nullable }; elapsed: Nullable; remaining: Nullable; eta: Nullable; material: string | null; nozzleDiameter: Nullable; sources: { remaining: string; layers: string; material: string; nozzle: string } };
  temperature: { nozzle: { current: Nullable; target: Nullable }; bed: { current: Nullable; target: Nullable } };
  fans: { cooling: Nullable; internal: boolean | null; exhaust: boolean | null };
  speedOverride: Nullable; position: { x: Nullable; y: Nullable; z: Nullable }; positionAt: number | null;
  camera: { state: 'loading' | 'live' | 'disabled' | 'unavailable' | 'reconnecting'; frameAt: number | null };
  health: { printer: boolean; api: boolean; tcp: boolean; latency: Nullable };
  capabilities: CommandKind[]; homed: boolean; model: { id: string; filename: string; warning: string | null } | null;
};
export type DashboardSnapshot = { serverAt: number; receivedAt: number | null; bridgeOnline: boolean; paired: boolean; telemetry: Telemetry | null; samples: Sample[]; history: JobRecord[]; commands: { id: string; kind: string; status: string; message: string | null; createdAt: number }[] };
export function emptyTelemetry(): Telemetry {
  return { version: 1, sampledAt: null, printer: { state:'offline', error:null, firmware:null, tvoc:null, light:null }, job: { id:null, filename:null, progress:null, layer:{current:null,total:null}, elapsed:null, remaining:null, eta:null, material:null, nozzleDiameter:null, sources:{remaining:'unavailable',layers:'unavailable',material:'unavailable',nozzle:'configured'} }, temperature:{nozzle:{current:null,target:null},bed:{current:null,target:null}}, fans:{cooling:null,internal:null,exhaust:null}, speedOverride:null,position:{x:null,y:null,z:null},positionAt:null,camera:{state:'loading',frameAt:null},health:{printer:false,api:false,tcp:false,latency:null},capabilities:[],homed:false,model:null };
}
