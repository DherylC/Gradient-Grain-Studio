import Dexie, { type EntityTable } from 'dexie';
import { cloneGradientConfig } from '../lib/defaultConfig.ts';
import type {
  CustomPalette,
  GradientConfig,
  PaletteCategory,
  SavedProject,
} from '../types/studio.ts';

class StudioDatabase extends Dexie {
  projects!: EntityTable<SavedProject, 'id'>;
  customPalettes!: EntityTable<CustomPalette, 'id'>;

  constructor() {
    super('ChromaGrainStudioDB');
    this.version(1).stores({
      projects: 'id, name, updatedAt, *tags',
      customPalettes: 'id, category, createdAt',
    });
    this.version(2)
      .stores({
        projects: 'id, name, updatedAt, *tags',
        customPalettes: 'id, category, createdAt',
      })
      .upgrade((tx) =>
        tx
          .table('projects')
          .toCollection()
          .modify((proj: SavedProject) => {
            if (proj && proj.config) {
              proj.config = cloneGradientConfig(proj.config);
            }
          }),
      );
  }
}

export const studioDb = new StudioDatabase();

function createRecordId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function createProject(params: {
  name: string;
  tags: string[];
  config: GradientConfig;
  thumbnail: string;
}): Promise<SavedProject> {
  const now = Date.now();
  const project: SavedProject = {
    id: createRecordId('proj'),
    name: params.name.trim() || 'Untitled Gradient',
    tags: params.tags.filter((t) => t.trim().length > 0),
    createdAt: now,
    updatedAt: now,
    config: cloneGradientConfig(params.config),
    thumbnail: params.thumbnail,
  };
  await studioDb.projects.add(project);
  return project;
}

export async function updateProject(
  id: string,
  params: {
    name: string;
    tags: string[];
    config: GradientConfig;
    thumbnail: string;
  },
): Promise<SavedProject> {
  const existing = await studioDb.projects.get(id);
  const now = Date.now();
  const updated: SavedProject = {
    id,
    name: params.name.trim() || 'Untitled Gradient',
    tags: params.tags.filter((t) => t.trim().length > 0),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
    config: cloneGradientConfig(params.config),
    thumbnail: params.thumbnail,
  };
  await studioDb.projects.put(updated);
  return updated;
}

export async function duplicateProject(project: SavedProject): Promise<SavedProject> {
  const now = Date.now();
  const copy: SavedProject = {
    id: createRecordId('proj'),
    name: `${project.name} (Copy)`,
    tags: [...project.tags],
    createdAt: now,
    updatedAt: now,
    config: cloneGradientConfig(project.config),
    thumbnail: project.thumbnail,
  };
  await studioDb.projects.add(copy);
  return copy;
}

export async function renameProject(id: string, nextName: string): Promise<void> {
  const trimmed = nextName.trim();
  if (!trimmed) return;
  await studioDb.projects.update(id, { name: trimmed, updatedAt: Date.now() });
}

export async function deleteProject(id: string): Promise<void> {
  await studioDb.projects.delete(id);
}

export async function deleteProjects(ids: string[]): Promise<void> {
  await studioDb.projects.bulkDelete(ids);
}

export async function saveCustomPalette(params: {
  name: string;
  category: PaletteCategory;
  colorBack: string;
  colors: string[];
}): Promise<CustomPalette> {
  const palette: CustomPalette = {
    id: createRecordId('pal'),
    name: params.name.trim() || 'Custom Palette',
    category: params.category,
    colorBack: params.colorBack,
    colors: [...params.colors],
    createdAt: Date.now(),
  };
  await studioDb.customPalettes.add(palette);
  return palette;
}

export async function deleteCustomPalette(id: string): Promise<void> {
  await studioDb.customPalettes.delete(id);
}
