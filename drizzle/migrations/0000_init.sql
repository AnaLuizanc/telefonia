CREATE TABLE "aparelho_fixo" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "aparelho_fixo_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"fornecedor_id" bigint NOT NULL,
	"contrato_telefonia_id" bigint,
	"marca" varchar(100) NOT NULL,
	"modelo" varchar(100) NOT NULL,
	"tecnologia" varchar(100) NOT NULL,
	"endereco_ip" varchar(45),
	"localizacao" varchar(255),
	"status_conservacao" varchar(30) NOT NULL,
	"status_operacional" varchar(30) NOT NULL,
	"observacoes" text,
	CONSTRAINT "aparelho_fixo_enderecoIp_unique" UNIQUE("endereco_ip")
);
--> statement-breakpoint
CREATE TABLE "celular_movel" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "celular_movel_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"imei" varchar(20) NOT NULL,
	"marca" varchar(100) NOT NULL,
	"modelo" varchar(100) NOT NULL,
	"data_aquisicao" date,
	"status_conservacao" varchar(30) NOT NULL,
	"status_operacional" varchar(30) NOT NULL,
	"observacoes" text,
	CONSTRAINT "celular_movel_imei_unique" UNIQUE("imei")
);
--> statement-breakpoint
CREATE TABLE "chip_operadora" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "chip_operadora_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"fornecedor_id" bigint NOT NULL,
	"contrato_telefonia_id" bigint,
	"numero" varchar(30) NOT NULL,
	"iccid" varchar(25) NOT NULL,
	"plano_dados" varchar(255),
	"status" varchar(20) NOT NULL,
	"observacoes" text,
	CONSTRAINT "chip_operadora_numero_unique" UNIQUE("numero"),
	CONSTRAINT "chip_operadora_iccid_unique" UNIQUE("iccid")
);
--> statement-breakpoint
CREATE TABLE "contrato_telefonia" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "contrato_telefonia_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"fornecedor_id" bigint NOT NULL,
	"objeto_contrato" varchar(500) NOT NULL,
	"valor_mensal" numeric(12, 2) NOT NULL,
	"quantidade_aparelhos_fixos" integer,
	"data_inicio_vigencia" date NOT NULL,
	"data_fim_vigencia" date NOT NULL,
	"metricas_sla" text,
	"contrato_pdf" varchar(500) NOT NULL,
	"status" varchar(20) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dotacao" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "dotacao_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"nome" varchar(255) NOT NULL,
	"finalidade" varchar(500),
	"secretaria_responsavel" varchar(255) NOT NULL,
	CONSTRAINT "dotacao_nome_unique" UNIQUE("nome")
);
--> statement-breakpoint
CREATE TABLE "emprestimo" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "emprestimo_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"funcionario_id" bigint NOT NULL,
	"usuario_id" bigint NOT NULL,
	"celular_movel_id" bigint,
	"chip_operadora_id" bigint,
	"data_entrega" date NOT NULL,
	"data_devolucao_prevista" date,
	"data_devolucao_celular" date,
	"data_devolucao_chip" date,
	"conservacao_entrega" varchar(30),
	"conservacao_devolucao" varchar(30),
	"termo_responsabilidade_pdf" varchar(500) NOT NULL,
	"observacoes" text
);
--> statement-breakpoint
CREATE TABLE "fornecedor" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "fornecedor_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"razao_social" varchar(255) NOT NULL,
	"cnpj" varchar(18) NOT NULL,
	"email" varchar(255),
	"telefone" varchar(30),
	"url_site" varchar(500),
	"email_suporte" varchar(255),
	"telefone_suporte" varchar(30),
	"url_site_suporte" varchar(500),
	"status" varchar(20) DEFAULT 'Ativo' NOT NULL,
	"observacoes" text,
	CONSTRAINT "fornecedor_cnpj_unique" UNIQUE("cnpj")
);
--> statement-breakpoint
CREATE TABLE "funcionario" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "funcionario_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"setor_id" bigint NOT NULL,
	"matricula" varchar(30) NOT NULL,
	"nome_completo" varchar(255) NOT NULL,
	"cpf" varchar(14) NOT NULL,
	"email" varchar(255),
	"ramal_contato" varchar(30),
	"status" varchar(20) NOT NULL,
	CONSTRAINT "funcionario_matricula_unique" UNIQUE("matricula"),
	CONSTRAINT "funcionario_cpf_unique" UNIQUE("cpf")
);
--> statement-breakpoint
CREATE TABLE "log_sistema" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "log_sistema_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"usuario_id" bigint,
	"data_hora" timestamp DEFAULT now() NOT NULL,
	"origem" varchar(50) NOT NULL,
	"acao_realizada" varchar(100) NOT NULL,
	"modulo_afetado" varchar(100) NOT NULL,
	"detalhes" text
);
--> statement-breakpoint
CREATE TABLE "permissao_modulo" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "permissao_modulo_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"nome_modulo" varchar(100) NOT NULL,
	"visualizar" boolean NOT NULL,
	"gerenciar" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ramal" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ramal_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"aparelho_fixo_id" bigint,
	"dotacao_id" bigint NOT NULL,
	"setor_id" bigint NOT NULL,
	"numero" varchar(30) NOT NULL,
	"senha_sip" varchar(255),
	"eh_virtual" boolean NOT NULL,
	"falhas_consecutivas" integer DEFAULT 0 NOT NULL,
	"status" varchar(20) NOT NULL,
	"observacoes" text,
	CONSTRAINT "ramal_aparelhoFixoId_unique" UNIQUE("aparelho_fixo_id"),
	CONSTRAINT "ramal_numero_unique" UNIQUE("numero")
);
--> statement-breakpoint
CREATE TABLE "registro_inatividade" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "registro_inatividade_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"ramal_id" bigint NOT NULL,
	"data_hora_inicio" timestamp NOT NULL,
	"data_hora_fim" timestamp,
	"observacoes" text
);
--> statement-breakpoint
CREATE TABLE "setor" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "setor_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"nome" varchar(255) NOT NULL,
	"secretaria" varchar(255) NOT NULL,
	"editado_localmente" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usuario" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "usuario_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"funcionario_id" bigint NOT NULL,
	"senha_hash" varchar(255) NOT NULL,
	"perfil_acesso" varchar(20) NOT NULL,
	"status" varchar(20) NOT NULL,
	CONSTRAINT "usuario_funcionarioId_unique" UNIQUE("funcionario_id")
);
--> statement-breakpoint
CREATE TABLE "usuario_permissao" (
	"usuario_id" bigint NOT NULL,
	"permissao_modulo_id" bigint NOT NULL,
	CONSTRAINT "usuario_permissao_usuario_id_permissao_modulo_id_pk" PRIMARY KEY("usuario_id","permissao_modulo_id")
);
--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ADD CONSTRAINT "aparelho_fixo_fornecedor_id_fornecedor_id_fk" FOREIGN KEY ("fornecedor_id") REFERENCES "public"."fornecedor"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aparelho_fixo" ADD CONSTRAINT "aparelho_fixo_contrato_telefonia_id_contrato_telefonia_id_fk" FOREIGN KEY ("contrato_telefonia_id") REFERENCES "public"."contrato_telefonia"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD CONSTRAINT "chip_operadora_fornecedor_id_fornecedor_id_fk" FOREIGN KEY ("fornecedor_id") REFERENCES "public"."fornecedor"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chip_operadora" ADD CONSTRAINT "chip_operadora_contrato_telefonia_id_contrato_telefonia_id_fk" FOREIGN KEY ("contrato_telefonia_id") REFERENCES "public"."contrato_telefonia"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contrato_telefonia" ADD CONSTRAINT "contrato_telefonia_fornecedor_id_fornecedor_id_fk" FOREIGN KEY ("fornecedor_id") REFERENCES "public"."fornecedor"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emprestimo" ADD CONSTRAINT "emprestimo_funcionario_id_funcionario_id_fk" FOREIGN KEY ("funcionario_id") REFERENCES "public"."funcionario"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emprestimo" ADD CONSTRAINT "emprestimo_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emprestimo" ADD CONSTRAINT "emprestimo_celular_movel_id_celular_movel_id_fk" FOREIGN KEY ("celular_movel_id") REFERENCES "public"."celular_movel"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emprestimo" ADD CONSTRAINT "emprestimo_chip_operadora_id_chip_operadora_id_fk" FOREIGN KEY ("chip_operadora_id") REFERENCES "public"."chip_operadora"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "funcionario" ADD CONSTRAINT "funcionario_setor_id_setor_id_fk" FOREIGN KEY ("setor_id") REFERENCES "public"."setor"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "log_sistema" ADD CONSTRAINT "log_sistema_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ramal" ADD CONSTRAINT "ramal_aparelho_fixo_id_aparelho_fixo_id_fk" FOREIGN KEY ("aparelho_fixo_id") REFERENCES "public"."aparelho_fixo"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ramal" ADD CONSTRAINT "ramal_dotacao_id_dotacao_id_fk" FOREIGN KEY ("dotacao_id") REFERENCES "public"."dotacao"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ramal" ADD CONSTRAINT "ramal_setor_id_setor_id_fk" FOREIGN KEY ("setor_id") REFERENCES "public"."setor"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registro_inatividade" ADD CONSTRAINT "registro_inatividade_ramal_id_ramal_id_fk" FOREIGN KEY ("ramal_id") REFERENCES "public"."ramal"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_funcionario_id_funcionario_id_fk" FOREIGN KEY ("funcionario_id") REFERENCES "public"."funcionario"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuario_permissao" ADD CONSTRAINT "usuario_permissao_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuario_permissao" ADD CONSTRAINT "usuario_permissao_permissao_modulo_id_permissao_modulo_id_fk" FOREIGN KEY ("permissao_modulo_id") REFERENCES "public"."permissao_modulo"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "log_sistema_data_hora_idx" ON "log_sistema" USING btree ("data_hora");--> statement-breakpoint
CREATE INDEX "registro_inatividade_ramal_idx" ON "registro_inatividade" USING btree ("ramal_id");