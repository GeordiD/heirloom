import {
  MAX_RECIPE_FILE_SIZE_BYTES,
  addRecipeByUrlSchema,
  addRecipeManuallySchema,
  processRecipeUploadSchema,
  uploadRecipeFileSchema,
  uploadRecipePhotosSchema,
  type AddRecipeManuallyInput,
  type RecipeImportResult,
  type RecipeUploadResult,
} from '@heirloom/api-contract';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { HttpError } from '#server/utils/createError';
import { apiError } from './errors';
import { validateJson } from './validation';

export interface ImportRouteDependencies {
  addRecipeByUrl(url: string): Promise<RecipeImportResult>;
  addRecipeManually(input: AddRecipeManuallyInput): Promise<RecipeImportResult>;
  addRecipeByFile(uploadId: string): Promise<RecipeImportResult>;
  addRecipeByPhoto(uploadId: string): Promise<RecipeImportResult>;
}

const allowedFileExtensions = new Set(['.txt', '.html', '.htm', '.pdf']);
const fileSizeMessage = 'File is too large (max 10MB)';

// The wire limits include base64 expansion and the JSON envelope.
const fileBodyLimit = bodyLimit({
  maxSize: 14 * 1024 * 1024,
  onError: (c) => c.json(apiError('PAYLOAD_TOO_LARGE', fileSizeMessage), 413),
});
const photoBodyLimit = bodyLimit({
  maxSize: 128 * 1024 * 1024,
  onError: (c) => c.json(apiError('PAYLOAD_TOO_LARGE', 'Photo upload is too large'), 413),
});

async function completeImport(c: Context, result: Promise<RecipeImportResult>) {
  try {
    return c.json(await result, 201);
  } catch (error) {
    if (error instanceof HttpError && error.statusCode >= 400 && error.statusCode < 500) {
      return c.json(apiError('IMPORT_FAILED', error.message), 400);
    }
    throw error;
  }
}

export function importRoutes(dependencies: ImportRouteDependencies) {
  return new Hono()
    .post('/url', validateJson(addRecipeByUrlSchema), (c) =>
      completeImport(c, dependencies.addRecipeByUrl(c.req.valid('json').url)),
    )
    .post('/manual', validateJson(addRecipeManuallySchema), (c) =>
      completeImport(c, dependencies.addRecipeManually(c.req.valid('json'))),
    )
    .post('/file/upload', fileBodyLimit, validateJson(uploadRecipeFileSchema), async (c) => {
      const { data, fileName } = c.req.valid('json');
      const ext = extname(fileName).toLowerCase();
      if (!allowedFileExtensions.has(ext)) {
        return c.json(apiError('INVALID_INPUT', `Unsupported file type: ${ext}`), 400);
      }

      const file = Buffer.from(data, 'base64');
      if (file.byteLength > MAX_RECIPE_FILE_SIZE_BYTES) {
        return c.json(apiError('INVALID_INPUT', fileSizeMessage), 400);
      }

      const uploadId = randomUUID();
      const dir = join(tmpdir(), 'heirloom-files', uploadId);
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, `recipe${ext}`), file);
      return c.json({ uploadId } satisfies RecipeUploadResult, 201);
    })
    .post('/file/process', validateJson(processRecipeUploadSchema), (c) =>
      completeImport(c, dependencies.addRecipeByFile(c.req.valid('json').uploadId)),
    )
    .post('/photos/upload', photoBodyLimit, validateJson(uploadRecipePhotosSchema), async (c) => {
      const { photos } = c.req.valid('json');
      const uploadId = randomUUID();
      const dir = join(tmpdir(), 'heirloom-photos', uploadId);
      await mkdir(dir, { recursive: true });

      // The compression job detects the format from bytes, not the filename.
      for (const [index, photo] of photos.entries()) {
        await writeFile(join(dir, `photo-${index}.img`), Buffer.from(photo.data, 'base64'));
      }
      return c.json({ uploadId } satisfies RecipeUploadResult, 201);
    })
    .post('/photos/process', validateJson(processRecipeUploadSchema), (c) =>
      completeImport(c, dependencies.addRecipeByPhoto(c.req.valid('json').uploadId)),
    );
}
