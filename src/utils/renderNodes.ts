

import { type Edge, type Node } from "@xyflow/react";

type DiagramRow = Record<string, string | number | null | undefined>;

interface Segment {
    inKey: string;
    nameKey: string;
    outKey: string;
}


const SEGMENTS: Record<string, Segment[]> = {
    chw_table: [
        { inKey: "in_chp", nameKey: "chp_name", outKey: "out_chp" },
        { inKey: "in_ch", nameKey: "ch_name", outKey: "out_ch" },
        { inKey: "in_zp", nameKey: "zp_name", outKey: "out_zp" },
        { inKey: "in_load", nameKey: "load_name", outKey: "out_load" },
    ],
    cw_table: [
        { inKey: "in_cwp", nameKey: "cwp_name", outKey: "out_cwp" },
        { inKey: "in_ch", nameKey: "ch_name", outKey: "out_ch" },
        { inKey: "in_ct", nameKey: "ct_name", outKey: "out_ct" },
    ],
};

const COLUMN_WIDTH = 190;
const ROW_HEIGHT = 90;
const JUNCTION_SIZE = 40;
const RETURN_OFFSET = 30;

export const renderNodes = (
    originalData: DiagramRow[],
    tableType: string,
): { nodes: Node[]; edges: Edge[] } => {
    const segments = SEGMENTS[tableType] ?? [];
    const nodes: Node[] = [];
    const edges: Edge[] = [];

    const junctions = new Map<string, { col: number; label: string; rowIndices: number[] }>();
    const edgeIds = new Set<string>();

    const junctionValues = new Map<string, Set<string>>();

    const addEdge = (source: string, target: string, returnLane?: number) => {
        const id = `${source}->${target}`;
        if (edgeIds.has(id)) return;
        edgeIds.add(id);
        edges.push(returnLane === undefined
            ? { id, source, target }
            : {
                id,
                source,
                target,
                type: "return",
                sourceHandle: "return-source",
                targetHandle: "return-target",
                data: { lane: returnLane },
            });
    };

    const addJunction = (
        key: string,
        value: string,
        col: number,
        rowIndex: number,
    ) => {
        const id = `${key}-${value}`;
        const existing = junctions.get(id);
        if (existing) {
            existing.rowIndices.push(rowIndex);
        } else {
            junctions.set(id, { col, label: value, rowIndices: [rowIndex] });
        }

        const values = junctionValues.get(key);
        if (values) {
            values.add(value);
        } else {
            junctionValues.set(key, new Set([value]));
        }
    };

    originalData.forEach((row, rowIndex) => {
        segments.forEach((segment, segmentIndex) => {
            const inValue = row[segment.inKey];
            const name = row[segment.nameKey];
            const outValue = row[segment.outKey];

            if (inValue == null || name == null || outValue == null) {
                return;
            }

            const baseCol = segmentIndex * 3;
            const inId = `${segment.inKey}-${inValue}`;
            const outId = `${segment.outKey}-${outValue}`;
            const equipmentId = `${segment.nameKey}-row${rowIndex}`;

            addJunction(segment.inKey, String(inValue), baseCol, rowIndex);
            addJunction(segment.outKey, String(outValue), baseCol + 2, rowIndex);

            nodes.push({
                id: equipmentId,
                type: "equipment",
                position: {
                    x: (baseCol + 1) * COLUMN_WIDTH,
                    y: rowIndex * ROW_HEIGHT,
                },
                data: { label: String(name) },
            });

            addEdge(inId, equipmentId);
            addEdge(equipmentId, outId);
        });
    });

    // Connect same-numbered junctions between adjacent segments in the fixed system order
    // (e.g. CHP → CH → ZP → Load). A segment is skipped only when it has no data in the whole table,
    // so a row missing ZP can never link CH directly to Load.
    const activeSegments = segments.filter((segment) => junctionValues.has(segment.inKey));

    activeSegments.slice(1).forEach((segment, index) => {
        const prevSegment = activeSegments[index];
        const outValues = junctionValues.get(prevSegment.outKey);
        const inValues = junctionValues.get(segment.inKey);
        if (!outValues || !inValues) return;

        outValues.forEach((value) => {
            if (inValues.has(value)) {
                addEdge(`${prevSegment.outKey}-${value}`, `${segment.inKey}-${value}`);
            }
        });
    });

    // Close the loop only where the last outlet number equals the first inlet number.
    // Each loop shifts its last junction right and first junction left by its lane, so deeper
    // lanes sit farther out and the return lines neither overlap nor cross each other.
    const junctionOffsets = new Map<string, number>();
    const firstSegment = activeSegments[0];
    const lastSegment = activeSegments[activeSegments.length - 1];
    if (firstSegment && lastSegment && firstSegment !== lastSegment) {
        const firstValues = junctionValues.get(firstSegment.inKey);
        const lastValues = junctionValues.get(lastSegment.outKey);
        let returnLane = 0;

        lastValues?.forEach((value) => {
            if (firstValues?.has(value)) {
                const sourceId = `${lastSegment.outKey}-${value}`;
                const targetId = `${firstSegment.inKey}-${value}`;
                const offset = (returnLane + 1) * RETURN_OFFSET;
                junctionOffsets.set(sourceId, offset);
                junctionOffsets.set(targetId, -offset);
                addEdge(sourceId, targetId, returnLane++);
            }
        });
    }

    junctions.forEach(({ col, label, rowIndices }, id) => {
        const avgRow =
            rowIndices.reduce((sum, index) => sum + index, 0) / rowIndices.length;
        nodes.push({
            id,
            type: "junction",
            position: {
                x: col * COLUMN_WIDTH + (COLUMN_WIDTH - JUNCTION_SIZE) / 2 + (junctionOffsets.get(id) ?? 0),
                y: avgRow * ROW_HEIGHT,
            },
            data: { label },
        });
    });

    // Keep left-shifted first junctions inside the initial viewport.
    const minX = Math.min(0, ...nodes.map((node) => node.position.x));
    if (minX < 0) {
        nodes.forEach((node) => {
            node.position.x -= minX;
        });
    }

    return { nodes, edges };
};