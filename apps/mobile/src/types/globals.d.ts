declare var require: {
  (id: string): any;
  resolve?: (id: string) => string;
};

declare var process: {
  env: Record<string, string | undefined>;
};
