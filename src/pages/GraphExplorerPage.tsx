import { useEffect, useMemo, useRef, useState } from 'react';
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import { List, Maximize2, Network, ZoomIn, ZoomOut } from 'lucide-react';
import {
  Button,
  Card,
  Chip,
  Input,
  PageHeader,
  SegmentedControl,
  SideDrawer,
  SourceCard,
  StatusBadge,
} from '../components/ui/Primitives';
import { UI_DICT, formatNum, localizeText } from '../data/i18n';
import { getCoverageStats } from '../logic/retrieval';
import { useAppStore } from '../store/useAppStore';
import type { Entity, EntityType, VerificationStatus } from '../types/domain';

interface GraphNode extends SimulationNodeDatum {
  id: string;
  label: string;
  type: EntityType;
  entity: Entity;
  status: VerificationStatus;
}

interface GraphLink extends SimulationLinkDatum<GraphNode> {
  id: string;
  relation: string;
}

const NODE_COLORS: Record<string, string> = {
  university: '#237A52',
  scholarship: '#3FAE7A',
  city: '#2F6F8F',
  visa_step: '#B7791F',
  organization: '#4F6B5E',
  program: '#2F9566',
};

export default function GraphExplorerPage() {
  const { settings, dataset } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];

  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | EntityType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [links, setLinks] = useState<GraphLink[]>([]);

  const draggingRef = useRef<{ nodeId: string } | null>(null);
  const panningRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const coverage = useMemo(
    () => getCoverageStats(dataset.facts, dataset.sources),
    [dataset.facts, dataset.sources],
  );

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    const entities = dataset.entities.filter((e) => {
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (q && !localizeText(e.name, lang).toLowerCase().includes(q) && !e.name.en.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    const entityIds = new Set(entities.map((e) => e.id));
    const facts = dataset.facts.filter((f) => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      return entityIds.has(f.subjectId) && (!f.objectId || entityIds.has(f.objectId));
    });
    return { entities, facts };
  }, [dataset.entities, dataset.facts, lang, search, statusFilter, typeFilter]);

  useEffect(() => {
    const width = 820;
    const height = 480;
    const simNodes: GraphNode[] = filteredData.entities.map((entity) => {
      const entityFacts = dataset.facts.filter((f) => f.subjectId === entity.id);
      const status: VerificationStatus = entityFacts.some((f) => f.status === 'verified')
        ? 'verified'
        : entityFacts.some((f) => f.status === 'disputed')
          ? 'disputed'
          : entityFacts.some((f) => f.status === 'alumni_reported')
            ? 'alumni_reported'
            : 'needs_review';
      return {
        id: entity.id,
        label: localizeText(entity.name, lang),
        type: entity.type,
        entity,
        status,
      };
    });

    const nodeIds = new Set(simNodes.map((n) => n.id));
    const simLinks: GraphLink[] = filteredData.facts
      .filter((f) => f.objectId && nodeIds.has(f.subjectId) && nodeIds.has(f.objectId))
      .map((f) => ({
        id: f.id,
        source: f.subjectId,
        target: f.objectId as string,
        relation: f.relation.replace(/_/g, ' '),
      }));

    const sim = forceSimulation(simNodes)
      .force(
        'link',
        forceLink<GraphNode, GraphLink>(simLinks)
          .id((n) => n.id)
          .distance(130),
      )
      .force('charge', forceManyBody().strength(-360))
      .force('center', forceCenter(width / 2, height / 2))
      .force('collide', forceCollide(48));

    sim.on('tick', () => {
      setNodes([...simNodes]);
      setLinks([...simLinks]);
    });

    return () => {
      sim.stop();
    };
  }, [dataset.facts, filteredData.entities, filteredData.facts, lang]);

  const entityFacts = selectedEntity
    ? dataset.facts.filter(
        (f) => f.subjectId === selectedEntity.id || f.objectId === selectedEntity.id,
      )
    : [];
  const entitySources = selectedEntity
    ? dataset.sources.filter((s) =>
        entityFacts.some((f) => f.sourceIds.includes(s.id)) ||
        selectedEntity.attributes.sourceId === s.id,
      )
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.nav.graph }]}
        title={d.nav.graph}
        subtitle="Explore how universities, scholarships, cities, and visa steps link to verified sources."
        action={
          <SegmentedControl
            ariaLabel="Graph display mode"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'graph', label: 'Graph' },
              { value: 'list', label: 'List view' },
            ]}
          />
        }
      />

      {/* Live coverage stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card soft>
          <p className="text-xs text-[#4F6B5E]">Entities</p>
          <p className="text-2xl font-semibold text-[#14352A] tabular-nums">
            {formatNum(dataset.entities.length, lang, settings.urduNumerals)}
          </p>
        </Card>
        <Card soft>
          <p className="text-xs text-[#4F6B5E]">Facts</p>
          <p className="text-2xl font-semibold text-[#14352A] tabular-nums">
            {formatNum(coverage.totalFacts, lang, settings.urduNumerals)}
          </p>
        </Card>
        <Card soft>
          <p className="text-xs text-[#4F6B5E]">Official coverage</p>
          <p className="text-2xl font-semibold text-[#237A52] tabular-nums">
            {formatNum(coverage.officialCoveragePct, lang, settings.urduNumerals)}%
          </p>
        </Card>
        <Card soft>
          <p className="text-xs text-[#4F6B5E]">Verified facts</p>
          <p className="text-2xl font-semibold text-[#14352A] tabular-nums">
            {formatNum(coverage.verifiedCount, lang, settings.urduNumerals)}
          </p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search entities…"
            className="sm:max-w-xs"
          />
          <div className="flex flex-wrap gap-1.5 items-center">
            {(['all', 'university', 'scholarship', 'city', 'visa_step', 'organization'] as const).map((t) => (
              <Chip key={t} active={typeFilter === t} onClick={() => setTypeFilter(t)}>
                <span className="capitalize">{t.replace('_', ' ')}</span>
              </Chip>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[#4F6B5E] me-1">Status:</span>
          {(['all', 'verified', 'alumni_reported', 'needs_review', 'disputed'] as const).map((s) => (
            <Chip key={s} active={statusFilter === s} onClick={() => setStatusFilter(s)}>
              <span className="capitalize">{s.replace('_', ' ')}</span>
            </Chip>
          ))}
        </div>
      </Card>

      {viewMode === 'graph' ? (
        <Card className="p-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5E8DC] px-4 py-2.5 bg-[#F7FBF8]">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#4F6B5E]">
              {Object.entries(NODE_COLORS)
                .slice(0, 5)
                .map(([key, color]) => (
                  <span key={key} className="inline-flex items-center gap-1.5 capitalize">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                    {key.replace('_', ' ')}
                  </span>
                ))}
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => setZoom((z) => Math.min(2, z + 0.15))} aria-label="Zoom in">
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))} aria-label="Zoom out">
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                aria-label="Fit to screen"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <svg
            ref={svgRef}
            viewBox="0 0 820 480"
            className="w-full h-[460px] bg-[#F7FBF8] cursor-grab active:cursor-grabbing select-none"
            onPointerDown={(e) => {
              if ((e.target as Element).tagName === 'svg') {
                panningRef.current = {
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: pan.x,
                  origY: pan.y,
                };
              }
            }}
            onPointerMove={(e) => {
              if (panningRef.current) {
                setPan({
                  x: panningRef.current.origX + (e.clientX - panningRef.current.startX),
                  y: panningRef.current.origY + (e.clientY - panningRef.current.startY),
                });
              } else if (draggingRef.current && svgRef.current) {
                const rect = svgRef.current.getBoundingClientRect();
                const mx = ((e.clientX - rect.left) / rect.width) * 820;
                const my = ((e.clientY - rect.top) / rect.height) * 480;
                const id = draggingRef.current.nodeId;
                setNodes((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, x: mx, y: my } : n)),
                );
              }
            }}
            onPointerUp={() => {
              panningRef.current = null;
              draggingRef.current = null;
            }}
          >
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {links.map((link) => {
                const src = link.source as GraphNode;
                const tgt = link.target as GraphNode;
                if (typeof src.x !== 'number' || typeof tgt.x !== 'number') return null;
                const mx = (src.x + tgt.x) / 2;
                const my = ((src.y ?? 0) + (tgt.y ?? 0)) / 2;
                return (
                  <g key={link.id}>
                    <line
                      x1={src.x}
                      y1={src.y}
                      x2={tgt.x}
                      y2={tgt.y}
                      stroke="#CBE9D6"
                      strokeWidth={2}
                    />
                    <text
                      x={mx}
                      y={my - 4}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#4F6B5E"
                    >
                      {link.relation}
                    </text>
                  </g>
                );
              })}

              {nodes.map((node) => {
                if (typeof node.x !== 'number' || typeof node.y !== 'number') return null;
                const fill = NODE_COLORS[node.type] ?? '#237A52';
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      draggingRef.current = { nodeId: node.id };
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEntity(node.entity);
                    }}
                  >
                    <circle
                      r={22}
                      fill={fill}
                      stroke="#FFFFFF"
                      strokeWidth={3}
                    />
                    <text
                      y={36}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="#14352A"
                    >
                      {node.label.slice(0, 20)}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </Card>
      ) : (
        <Card className="divide-y divide-[#EEF7F1]">
          {filteredData.entities.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => setSelectedEntity(e)}
              className="w-full py-3.5 flex items-center justify-between gap-3 text-start hover:bg-[#F7FBF8] px-2 rounded-[8px] cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14352A] truncate">
                  {localizeText(e.name, lang)}
                </p>
                <p className="text-xs text-[#4F6B5E] capitalize">{e.type.replace('_', ' ')}</p>
              </div>
              <List className="h-4 w-4 text-[#4F6B5E] shrink-0" />
            </button>
          ))}
        </Card>
      )}

      <SideDrawer
        open={Boolean(selectedEntity)}
        onClose={() => setSelectedEntity(null)}
        title={selectedEntity ? localizeText(selectedEntity.name, lang) : 'Entity details'}
      >
        {selectedEntity && (
          <div className="space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold capitalize text-[#237A52]">
                <Network className="h-3.5 w-3.5" />
                {selectedEntity.type.replace('_', ' ')}
              </span>
              <p className="text-sm text-[#4F6B5E]">
                {localizeText(selectedEntity.description, lang)}
              </p>
            </div>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase text-[#4F6B5E]">
                Connected facts ({entityFacts.length})
              </h3>
              {entityFacts.length === 0 ? (
                <p className="text-xs text-[#4F6B5E]">No connected facts yet.</p>
              ) : (
                entityFacts.map((f) => (
                  <div key={f.id} className="rounded-[10px] border border-[#D5E8DC] bg-[#F1F9F4] p-3 space-y-1.5">
                    <StatusBadge status={f.status} language={lang} isSample={f.isSample} />
                    <p className="text-sm text-[#14352A]">{localizeText(f.statement, lang)}</p>
                  </div>
                ))
              )}
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase text-[#4F6B5E]">
                Sources ({entitySources.length})
              </h3>
              {entitySources.map((s) => (
                <SourceCard key={s.id} source={s} language={lang} />
              ))}
            </section>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
