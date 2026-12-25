-- v1.8 (ADR-0044). Additive only: three enum values. No table, column or row is read or changed.
-- The new values are not used here: a value added in a transaction can be used only after it commits.
ALTER TYPE "public"."consent_kind" ADD VALUE 'aydinlatma_sunuldu';--> statement-breakpoint
ALTER TYPE "public"."consent_kind" ADD VALUE 'aydinlatma_okundu';--> statement-breakpoint
ALTER TYPE "public"."consent_kind" ADD VALUE 'yas_beyani';
