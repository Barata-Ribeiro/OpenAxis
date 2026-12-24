export type ShadcnChartFamily = 'area' | 'bar' | 'line' | 'pie' | 'radar' | 'radial' | 'tooltip';

export const shadcnColors = [
    'var(--chart-1, var(--ts-chart-1))',
    'var(--chart-2, var(--ts-chart-2))',
    'var(--chart-3, var(--ts-chart-3))',
    'var(--chart-4, var(--ts-chart-4))',
    'var(--chart-5, var(--ts-chart-5))',
] as const;

export function categoryColor(index: number) {
    const color = shadcnColors[index % shadcnColors.length] ?? shadcnColors[0];
    return index < shadcnColors.length ? color : `color-mix(in oklch, ${color} 70%, var(--foreground))`;
}
