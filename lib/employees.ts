import 'server-only';
import { db } from './db';
import type { Employee } from './types';

export function listEmployees(): Employee[] {
  return db().prepare('SELECT * FROM employees ORDER BY name').all() as Employee[];
}

export function getEmployee(id: string): Employee | undefined {
  return db().prepare('SELECT * FROM employees WHERE id=?').get(id) as Employee | undefined;
}

export function employeeMap(): Map<string, Employee> {
  return new Map(listEmployees().map((e) => [e.id, e]));
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}
