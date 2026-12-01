export const MAX_PROJECT_NAME_LENGTH = 120;

export function validateRequiredText(value: string, fieldName: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) throw new Error(`${fieldName} is required`);
  return trimmed;
}

export function validateProjectName(value: string): string {
  const name = validateRequiredText(value, "Project name");
  if (name.length > MAX_PROJECT_NAME_LENGTH) {
    throw new Error(`Project name must be ${MAX_PROJECT_NAME_LENGTH} characters or fewer`);
  }
  return name;
}
