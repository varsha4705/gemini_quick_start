import * as THREE from "three";

/**
 * Split a BufferGeometry into disconnected sub-geometries (islands).
 * Each island is a group of triangles that share vertices.
 */
export function splitGeometry(geometry: THREE.BufferGeometry): THREE.BufferGeometry[] {
    const index = geometry.index;
    if (!index) return [geometry];

    const indices = index.array;
    const triCount = indices.length / 3;
    const vertCount = geometry.attributes.position.count;

    const vertToTris: number[][] = new Array(vertCount);
    for (let i = 0; i < vertCount; i++) vertToTris[i] = [];
    for (let t = 0; t < triCount; t++) {
        vertToTris[indices[t * 3]].push(t);
        vertToTris[indices[t * 3 + 1]].push(t);
        vertToTris[indices[t * 3 + 2]].push(t);
    }

    const triComp = new Int32Array(triCount).fill(-1);
    let cid = 0;
    for (let t = 0; t < triCount; t++) {
        if (triComp[t] !== -1) continue;
        const stack = [t];
        triComp[t] = cid;
        while (stack.length > 0) {
            const c = stack.pop()!;
            for (let k = 0; k < 3; k++) {
                for (const nb of vertToTris[indices[c * 3 + k]]) {
                    if (triComp[nb] === -1) {
                        triComp[nb] = cid;
                        stack.push(nb);
                    }
                }
            }
        }
        cid++;
    }

    if (cid <= 1) return [geometry];

    const comps: number[][] = new Array(cid);
    for (let i = 0; i < cid; i++) comps[i] = [];
    for (let t = 0; t < triCount; t++) comps[triComp[t]].push(t);

    const position = geometry.attributes.position;
    const normal = geometry.attributes.normal;
    const uv = geometry.attributes.uv;

    return comps.map((tris) => {
        const vs = new Set<number>();
        for (const t of tris) {
            vs.add(indices[t * 3]);
            vs.add(indices[t * 3 + 1]);
            vs.add(indices[t * 3 + 2]);
        }
        const o2n = new Map<number, number>();
        let ni = 0;
        for (const v of vs) o2n.set(v, ni++);

        const nv = vs.size;
        const pos = new Float32Array(nv * 3);
        const nor = normal ? new Float32Array(nv * 3) : null;
        const uvs = uv ? new Float32Array(nv * 2) : null;

        for (const [ov, nvi] of o2n) {
            pos[nvi * 3] = position.getX(ov);
            pos[nvi * 3 + 1] = position.getY(ov);
            pos[nvi * 3 + 2] = position.getZ(ov);
            if (normal && nor) {
                nor[nvi * 3] = normal.getX(ov);
                nor[nvi * 3 + 1] = normal.getY(ov);
                nor[nvi * 3 + 2] = normal.getZ(ov);
            }
            if (uv && uvs) {
                uvs[nvi * 2] = uv.getX(ov);
                uvs[nvi * 2 + 1] = uv.getY(ov);
            }
        }

        const idx = new Uint32Array(tris.length * 3);
        for (let i = 0; i < tris.length; i++) {
            idx[i * 3] = o2n.get(indices[tris[i] * 3])!;
            idx[i * 3 + 1] = o2n.get(indices[tris[i] * 3 + 1])!;
            idx[i * 3 + 2] = o2n.get(indices[tris[i] * 3 + 2])!;
        }

        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        if (nor) g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
        if (uvs) g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
        g.setIndex(new THREE.BufferAttribute(idx, 1));
        g.computeBoundingBox();
        return g;
    });
}

export interface PieceInfo {
    size: THREE.Vector3;
    center: THREE.Vector3;
    verts: number;
}

export function getPieceInfo(geometry: THREE.BufferGeometry): PieceInfo {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    return { size, center, verts: geometry.attributes.position.count };
}
