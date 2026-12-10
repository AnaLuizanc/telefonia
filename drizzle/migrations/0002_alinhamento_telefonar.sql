TRUNCATE TABLE
	"emprestimo", "usuario", "chip_operadora", "celular_movel", "funcionario",
	"registro_inatividade", "ramal", "setor", "dotacao", "aparelho_fixo",
	"contrato_telefonia", "fornecedor"
	RESTART IDENTITY CASCADE;
--> statement-breakpoint
CREATE TABLE "anexo" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "anexo_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"contrato_telefonia_id" bigint,
	"emprestimo_id" bigint,
	"nome" varchar(255),
	"caminho_anexo" varchar(255) NOT NULL,
	"tamanho" bigint DEFAULT 0 NOT NULL,
	"tipo_anexo" varchar(30) NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"created_by" varchar(60),
	"created_at" timestamp DEFAULT now(),
	"updated_by" varchar(60),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "anexo_emprestimoId_unique" UNIQUE("emprestimo_id"),
	CONSTRAINT "ck_anexos_vinculo_unico" CHECK (num_nonnulls("anexo"."contrato_telefonia_id", "anexo"."emprestimo_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "auditoria_revisao" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "auditoria_revisao_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"entidade" varchar(60) NOT NULL,
	"entidade_id" bigint NOT NULL,
	"operacao" varchar(20) NOT NULL,
	"usuario_login" varchar(60) NOT NULL,
	"usuario_nome" varchar(150),
	"data_hora" timestamp DEFAULT now() NOT NULL,
	"resumo" text,
	"dados_json" text
);
--> statement-breakpoint
CREATE TABLE "grupo_permissao" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "grupo_permissao_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"nome" varchar(60) NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"created_by" varchar(60),
	"created_at" timestamp DEFAULT now(),
	"updated_by" varchar(60),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "grupo_permissao_nome_unique" UNIQUE("nome")
);
--> statement-breakpoint
CREATE TABLE "grupo_permissao_permissao" (
	"grupo_permissao_id" bigint NOT NULL,
	"modulo" varchar(30) NOT NULL,
	"acao" varchar(20) NOT NULL,
	CONSTRAINT "grupo_permissao_permissao_grupo_permissao_id_modulo_acao_pk" PRIMARY KEY("grupo_permissao_id","modulo","acao")
);
--> statement-breakpoint
CREATE TABLE "marca" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "marca_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"nome" varchar(60) NOT NULL,
	"tipo" varchar(30) NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"created_by" varchar(60),
	"created_at" timestamp DEFAULT now(),
	"updated_by" varchar(60),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "uk_marcas_nome_tipo" UNIQUE("nome","tipo")
);
--> statement-breakpoint
ALTER TABLE "log_sistema" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "permissao_modulo" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "usuario_permissao" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "log_sistema" CASCADE;--> statement-breakpoint
DROP TABLE "permissao_modulo" CASCADE;--> statement-breakpoint
DROP TABLE "usuario_permissao" CASCADE;--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ALTER COLUMN "modelo" SET DATA TYPE varchar(60);--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ALTER COLUMN "tecnologia" SET DATA TYPE varchar(10);--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ALTER COLUMN "localizacao" SET DATA TYPE varchar(150);--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ALTER COLUMN "localizacao" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ALTER COLUMN "status_conservacao" SET DATA TYPE varchar(15);--> statement-breakpoint
ALTER TABLE "celular_movel" ALTER COLUMN "imei" SET DATA TYPE varchar(15);--> statement-breakpoint
ALTER TABLE "celular_movel" ALTER COLUMN "modelo" SET DATA TYPE varchar(60);--> statement-breakpoint
ALTER TABLE "celular_movel" ALTER COLUMN "status_conservacao" SET DATA TYPE varchar(15);--> statement-breakpoint
ALTER TABLE "chip_operadora" ALTER COLUMN "numero" SET DATA TYPE varchar(11);--> statement-breakpoint
ALTER TABLE "chip_operadora" ALTER COLUMN "iccid" SET DATA TYPE varchar(22);--> statement-breakpoint
ALTER TABLE "chip_operadora" ALTER COLUMN "imsi" SET DATA TYPE varchar(15);--> statement-breakpoint
ALTER TABLE "chip_operadora" ALTER COLUMN "ban" SET DATA TYPE varchar(30);--> statement-breakpoint
ALTER TABLE "chip_operadora" ALTER COLUMN "plano_dados" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "chip_operadora" ALTER COLUMN "franquia_voz" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "contrato_telefonia" ALTER COLUMN "objeto_contrato" SET DATA TYPE varchar(200);--> statement-breakpoint
ALTER TABLE "contrato_telefonia" ALTER COLUMN "quantidade_aparelhos_fixos" SET DEFAULT 0;--> statement-breakpoint
ALTER TABLE "contrato_telefonia" ALTER COLUMN "quantidade_aparelhos_fixos" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "dotacao" ALTER COLUMN "nome" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "dotacao" ALTER COLUMN "finalidade" SET DATA TYPE varchar(200);--> statement-breakpoint
ALTER TABLE "dotacao" ALTER COLUMN "secretaria_responsavel" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "emprestimo" ALTER COLUMN "conservacao_entrega" SET DATA TYPE varchar(15);--> statement-breakpoint
ALTER TABLE "emprestimo" ALTER COLUMN "conservacao_devolucao" SET DATA TYPE varchar(15);--> statement-breakpoint
ALTER TABLE "fornecedor" ALTER COLUMN "razao_social" SET DATA TYPE varchar(150);--> statement-breakpoint
ALTER TABLE "fornecedor" ALTER COLUMN "cnpj" SET DATA TYPE varchar(14);--> statement-breakpoint
ALTER TABLE "fornecedor" ALTER COLUMN "email" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "fornecedor" ALTER COLUMN "email" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "fornecedor" ALTER COLUMN "telefone" SET DATA TYPE varchar(11);--> statement-breakpoint
ALTER TABLE "fornecedor" ALTER COLUMN "url_site" SET DATA TYPE varchar(150);--> statement-breakpoint
ALTER TABLE "fornecedor" ALTER COLUMN "email_suporte" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "fornecedor" ALTER COLUMN "telefone_suporte" SET DATA TYPE varchar(11);--> statement-breakpoint
ALTER TABLE "fornecedor" ALTER COLUMN "url_site_suporte" SET DATA TYPE varchar(150);--> statement-breakpoint
ALTER TABLE "funcionario" ALTER COLUMN "matricula" SET DATA TYPE varchar(20);--> statement-breakpoint
ALTER TABLE "funcionario" ALTER COLUMN "nome_completo" SET DATA TYPE varchar(150);--> statement-breakpoint
ALTER TABLE "funcionario" ALTER COLUMN "cpf" SET DATA TYPE varchar(11);--> statement-breakpoint
ALTER TABLE "funcionario" ALTER COLUMN "email" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "funcionario" ALTER COLUMN "ramal_contato" SET DATA TYPE varchar(20);--> statement-breakpoint
ALTER TABLE "ramal" ALTER COLUMN "numero" SET DATA TYPE varchar(11);--> statement-breakpoint
ALTER TABLE "ramal" ALTER COLUMN "senha_sip" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "setor" ALTER COLUMN "nome" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "setor" ALTER COLUMN "secretaria" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "usuario" ALTER COLUMN "senha_hash" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ADD COLUMN "marca_id" bigint NOT NULL;--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "celular_movel" ADD COLUMN "marca_id" bigint NOT NULL;--> statement-breakpoint
ALTER TABLE "celular_movel" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "celular_movel" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "celular_movel" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "celular_movel" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "celular_movel" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "ativo" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "contrato_telefonia" ADD COLUMN "ativo" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "contrato_telefonia" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "contrato_telefonia" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "contrato_telefonia" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "contrato_telefonia" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "contrato_telefonia" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "dotacao" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "dotacao" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "dotacao" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "dotacao" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "dotacao" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "emprestimo" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "emprestimo" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "emprestimo" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "emprestimo" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "emprestimo" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "fornecedor" ADD COLUMN "ativo" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "fornecedor" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "fornecedor" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "fornecedor" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "fornecedor" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "fornecedor" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "funcionario" ADD COLUMN "ativo" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "funcionario" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "funcionario" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "funcionario" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "funcionario" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "funcionario" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "ramal" ADD COLUMN "ativo" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "ramal" ADD COLUMN "status_monitoramento" varchar(20) DEFAULT 'NAO_VERIFICADO' NOT NULL;--> statement-breakpoint
ALTER TABLE "ramal" ADD COLUMN "ultima_verificacao" timestamp;--> statement-breakpoint
ALTER TABLE "ramal" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ramal" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "ramal" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "ramal" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "ramal" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "setor" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "setor" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "setor" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "setor" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "setor" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "grupo_permissao_id" bigint NOT NULL;--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "login" varchar(60) NOT NULL;--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "autenticacao_ad" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "ativo" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "credencial_expirada" date NOT NULL;--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "tempo_limite_sessao" bigint DEFAULT 1800 NOT NULL;--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "created_by" varchar(60);--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "updated_by" varchar(60);--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "updated_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "anexo" ADD CONSTRAINT "anexo_contrato_telefonia_id_contrato_telefonia_id_fk" FOREIGN KEY ("contrato_telefonia_id") REFERENCES "public"."contrato_telefonia"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anexo" ADD CONSTRAINT "anexo_emprestimo_id_emprestimo_id_fk" FOREIGN KEY ("emprestimo_id") REFERENCES "public"."emprestimo"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grupo_permissao_permissao" ADD CONSTRAINT "grupo_permissao_permissao_grupo_permissao_id_grupo_permissao_id_fk" FOREIGN KEY ("grupo_permissao_id") REFERENCES "public"."grupo_permissao"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "auditoria_revisao_data_hora_idx" ON "auditoria_revisao" USING btree ("data_hora");--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ADD CONSTRAINT "aparelho_fixo_marca_id_marca_id_fk" FOREIGN KEY ("marca_id") REFERENCES "public"."marca"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "celular_movel" ADD CONSTRAINT "celular_movel_marca_id_marca_id_fk" FOREIGN KEY ("marca_id") REFERENCES "public"."marca"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_grupo_permissao_id_grupo_permissao_id_fk" FOREIGN KEY ("grupo_permissao_id") REFERENCES "public"."grupo_permissao"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uk_emprestimos_celular_ativo" ON "emprestimo" USING btree ("celular_movel_id") WHERE "emprestimo"."celular_movel_id" IS NOT NULL AND "emprestimo"."data_devolucao_celular" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "uk_emprestimos_chip_ativo" ON "emprestimo" USING btree ("chip_operadora_id") WHERE "emprestimo"."chip_operadora_id" IS NOT NULL AND "emprestimo"."data_devolucao_chip" IS NULL;--> statement-breakpoint
ALTER TABLE "aparelho_fixo" DROP COLUMN "marca";--> statement-breakpoint
ALTER TABLE "celular_movel" DROP COLUMN "marca";--> statement-breakpoint
ALTER TABLE "chip_operadora" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "contrato_telefonia" DROP COLUMN "contrato_pdf";--> statement-breakpoint
ALTER TABLE "contrato_telefonia" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "emprestimo" DROP COLUMN "termo_responsabilidade_pdf";--> statement-breakpoint
ALTER TABLE "fornecedor" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "funcionario" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "ramal" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "usuario" DROP COLUMN "perfil_acesso";--> statement-breakpoint
ALTER TABLE "usuario" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_login_unique" UNIQUE("login");--> statement-breakpoint
ALTER TABLE "emprestimo" ADD CONSTRAINT "ck_emprestimos_celular_ou_chip" CHECK ("emprestimo"."celular_movel_id" IS NOT NULL OR "emprestimo"."chip_operadora_id" IS NOT NULL);