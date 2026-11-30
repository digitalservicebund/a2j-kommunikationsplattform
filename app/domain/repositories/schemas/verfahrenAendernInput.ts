import { z } from "zod";
import { VerfahrenAendernRequestSchema } from "~/api/schemas/verfahrenAendernRequest";
import { BeteiligungenInputSchema } from "~/domain/repositories/schemas/beteiligungInput";

type VerfahrenAendernRequestDTO = z.infer<typeof VerfahrenAendernRequestSchema>;

/**
 * VerfahrenAendernInputSchema
 *
 * Domain-facing (camelCase) counterpart of VerfahrenAendernRequestSchema.
 * Routes validate form input against this schema; the parsed result is
 * already the snake_case wire DTO the API expects.
 */
export const VerfahrenAendernInputSchema = z
  .object({
    verfahrensgegenstand: z.string().min(1),
    kurzrubrum: z.string().nullable(),
    gerichtId: z.string(),
    beteiligungen: BeteiligungenInputSchema,
  })
  .transform((input): VerfahrenAendernRequestDTO => ({
    verfahrensgegenstand: input.verfahrensgegenstand,
    kurzrubrum: input.kurzrubrum,
    gericht_id: input.gerichtId,
    beteiligungen: input.beteiligungen,
  }));

export type VerfahrenAendernInput = z.input<typeof VerfahrenAendernInputSchema>;
