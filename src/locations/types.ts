import type * as THREE from "three";

export interface LocationBuild {
  id: string;
  name: string;
  sky: number;
  fog: number;
  fogNear: number;
  fogFar: number;
  hemiSky: number;
  hemiGround: number;
  sun: number;
  build: (arena: number) => THREE.Group;
}
