CREATE TABLE "brand_details" (
	"user_id" varchar(36) NOT NULL,
	"brand" varchar(40) NOT NULL,
	"job_title" varchar(100) NOT NULL,
	"phone" varchar(40) NOT NULL,
	"email" varchar(255) NOT NULL,
	CONSTRAINT "brand_details_user_id_brand_pk" PRIMARY KEY("user_id","brand")
);
--> statement-breakpoint
ALTER TABLE "brand_details" ADD CONSTRAINT "brand_details_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;