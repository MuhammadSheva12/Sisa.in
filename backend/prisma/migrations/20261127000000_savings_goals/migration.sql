CREATE TABLE "savings_goals" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "target_amount" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "savings_goals_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "savings_goals_target_amount_positive" CHECK ("target_amount" > 0)
);

CREATE TABLE "savings_contributions" (
    "id" UUID NOT NULL,
    "goal_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "note" VARCHAR(200),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "savings_contributions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "savings_contributions_amount_positive" CHECK ("amount" > 0)
);

CREATE INDEX "savings_goals_user_id_idx" ON "savings_goals"("user_id");
CREATE INDEX "savings_contributions_goal_id_idx" ON "savings_contributions"("goal_id");
CREATE INDEX "savings_contributions_date_idx" ON "savings_contributions"("date");

ALTER TABLE "savings_goals" ADD CONSTRAINT "savings_goals_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "savings_contributions" ADD CONSTRAINT "savings_contributions_goal_id_fkey"
  FOREIGN KEY ("goal_id") REFERENCES "savings_goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
