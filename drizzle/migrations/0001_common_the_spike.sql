ALTER TABLE "chip_operadora" ADD COLUMN "imsi" varchar(30) NOT NULL;--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "ban" varchar(50);--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "data_ativacao" date;--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "franquia_voz" varchar(255);--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "ciclo_faturamento_inicio" date;--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "ciclo_faturamento_fim" date;--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD CONSTRAINT "chip_operadora_imsi_unique" UNIQUE("imsi");