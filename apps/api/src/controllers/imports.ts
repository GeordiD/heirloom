import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { z } from 'zod';
import { HttpError } from '#src/utils/createError';
import { apiError } from '#src/utils/errors';
import { validateJson } from '#src/utils/validation';
import * as jobs from '#src/jobs/add-recipe/index';
import type { RecipeImportResult } from '#src/jobs/add-recipe/index';

// Validate the encoding without decoding large uploads twice.
const base64DataSchema = z
  .string()
  .min(1)
  .refine((data) => {
    if (data.length % 4 !== 0) return false;
    const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
    return !/[^a-zA-Z0-9+/]/.test(data.slice(0, data.length - padding));
  }, 'Expected base64 data');

const addRecipeByUrlSchema = z.object({ url: z.url() });

const addRecipeManuallySchema = z.object({
  name: z.string().min(1),
  ingredients: z.array(z.string().min(1)).min(1),
  instructions: z.array(z.string()),
});

const uploadRecipeFileSchema = z.object({
  data: base64DataSchema,
  fileName: z
    .string()
    .min(1)
    .max(255)
    .refine((name) => !name.includes('/') && !name.includes('\\') && !name.includes('\0')),
});

const uploadRecipePhotosSchema = z.object({
  photos: z
    .array(
      z.object({
        data: base64DataSchema,
        mimeType: z
          .string()
          .max(127)
          .regex(/^image\/[a-z0-9][a-z0-9.+-]*$/i),
      }),
    )
    .min(1)
    .max(10),
});

const processRecipeUploadSchema = z.object({ uploadId: z.uuid() });

type RecipeUploadResult = { uploadId: string };

const MAX_RECIPE_FILE_SIZE_BYTES = 10 * 1024 * 1024;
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
    return c.json<RecipeImportResult, 201>(await result, 201);
  } catch (error) {
    if (error instanceof HttpError && error.statusCode >= 400 && error.statusCode < 500) {
      return c.json(apiError('IMPORT_FAILED', error.message), 400);
    }
    throw error;
  }
}

export const importRoutes = new Hono()
  .post('/url', validateJson(addRecipeByUrlSchema), (c) =>
    completeImport(c, jobs.addRecipeByUrl(c.req.valid('json').url)),
  )
  .post('/manual', validateJson(addRecipeManuallySchema), (c) =>
    completeImport(c, jobs.addRecipeManually(c.req.valid('json'))),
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
    return c.json<RecipeUploadResult, 201>({ uploadId }, 201);
  })
  .post('/file/process', validateJson(processRecipeUploadSchema), (c) =>
    completeImport(c, jobs.addRecipeByFile(c.req.valid('json').uploadId)),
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
    return c.json<RecipeUploadResult, 201>({ uploadId }, 201);
  })
  .post('/photos/process', validateJson(processRecipeUploadSchema), (c) =>
    completeImport(c, jobs.addRecipeByPhoto(c.req.valid('json').uploadId)),
  );
