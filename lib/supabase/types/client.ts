import type { Database } from "./database";

// PostgreSQL accepts NULL for these function parameters. The generated schema
// cannot infer that from their declarations.
type NullableParameters = {
  commit_project_document: "path" | "filename" | "mime" | "bytes";
  manage_member: "desired";
  mutate_project: "expected";
  project_dashboard: "plant" | "po_year";
  project_list: "alarm_filter" | "plant" | "po_year" | "stage";
  public_workspace_config: "workspace_slug";
  public_project_dashboard: "plant" | "po_year";
  public_project_list: "alarm_filter" | "plant" | "po_year" | "stage";
};
type Functions = Database["public"]["Functions"];
type Arguments<Name extends keyof Functions> = Functions[Name]["Args"];
type NullableArgs<Name extends keyof NullableParameters> = {
  [Key in keyof Arguments<Name>]: Key extends NullableParameters[Name] ? Arguments<Name>[Key] | null : Arguments<Name>[Key];
};

export type AppDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions"> & {
    Functions: {
      [Name in keyof Functions]: Name extends keyof NullableParameters
        ? Omit<Functions[Name], "Args"> & { Args: NullableArgs<Name> }
        : Functions[Name];
    };
  };
};
