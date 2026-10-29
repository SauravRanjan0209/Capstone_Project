#!/usr/bin/env python3
"""Generate results charts for the research paper."""
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import numpy as np
import os

FIG_DIR = os.path.dirname(os.path.abspath(__file__))

# Use a clean, publication-quality style
plt.rcParams.update({
    'font.family': 'DejaVu Sans',
    'font.size': 10,
    'axes.titlesize': 12,
    'axes.labelsize': 10,
    'axes.spines.top': False,
    'axes.spines.right': False,
    'axes.grid': True,
    'grid.alpha': 0.25,
    'grid.linestyle': '--',
    'figure.dpi': 150,
})

# Palette (matches paper - no indigo/blue)
COLORS = {
    'emerald': '#10b981',
    'violet': '#8b5cf6',
    'amber': '#f59e0b',
    'rose': '#ec4899',
    'slate': '#475569',
    'sky': '#0ea5e9',
}

# ==================================================================
# Figure 4: AI module response times (measured during testing)
# ==================================================================
def fig_ai_latency():
    modules = ['Resume\nAnalysis', 'Skill\nMapping', 'Skill Gap\nAnalysis',
               'Recommen-\ndations', 'Candidate\nMatching', 'Demand\nPrediction']
    times = [5.9, 4.8, 5.4, 8.4, 7.0, 6.5]  # seconds, measured
    colors = [COLORS['emerald'], COLORS['violet'], COLORS['amber'],
              COLORS['sky'], COLORS['rose'], COLORS['slate']]

    fig, ax = plt.subplots(figsize=(7.0, 3.6))
    bars = ax.bar(modules, times, color=colors, edgecolor='white', linewidth=1.2)
    for bar, t in zip(bars, times):
        ax.text(bar.get_x() + bar.get_width() / 2, t + 0.15,
                f'{t}s', ha='center', va='bottom', fontsize=9, fontweight='bold')
    ax.set_ylabel('Response time (seconds)')
    ax.set_title('End-to-end AI module response times (LLM-backed, single request)')
    ax.set_ylim(0, max(times) * 1.20)
    ax.tick_params(axis='x', labelsize=9)
    plt.tight_layout()
    out = os.path.join(FIG_DIR, 'ai-latency.png')
    plt.savefig(out, bbox_inches='tight', facecolor='white')
    plt.close()
    print(f"  ✓ {os.path.basename(out)}")

# ==================================================================
# Figure 5: Application funnel — distribution across statuses
# ==================================================================
def fig_application_funnel():
    statuses = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected']
    counts = [50, 18, 11, 7, 14]  # from seed data
    colors = [COLORS['sky'], COLORS['amber'], COLORS['violet'],
              COLORS['emerald'], COLORS['rose']]

    fig, ax = plt.subplots(figsize=(6.8, 3.4))
    bars = ax.barh(statuses[::-1], counts[::-1], color=colors[::-1],
                   edgecolor='white', linewidth=1.2)
    for bar, c in zip(bars, counts[::-1]):
        ax.text(c + 0.6, bar.get_y() + bar.get_height() / 2,
                f'{c}', va='center', fontsize=9, fontweight='bold')
    ax.set_xlabel('Number of applications')
    ax.set_title('Application funnel across all seeded students')
    ax.set_xlim(0, max(counts) * 1.18)
    plt.tight_layout()
    out = os.path.join(FIG_DIR, 'application-funnel.png')
    plt.savefig(out, bbox_inches='tight', facecolor='white')
    plt.close()
    print(f"  ✓ {os.path.basename(out)}")

# ==================================================================
# Figure 6: Skill demand trend (multi-series line chart)
# ==================================================================
def fig_skill_demand():
    months = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct']
    # Synthetic but representative seeded data (avg across industries)
    series = {
        'Python':            [62, 68, 71, 75, 82, 88],
        'Machine Learning':  [45, 52, 58, 64, 71, 79],
        'React':             [55, 58, 60, 63, 66, 70],
        'AWS':               [38, 42, 45, 49, 54, 58],
        'Docker':            [30, 32, 35, 38, 40, 43],
        'TypeScript':        [40, 44, 48, 52, 56, 60],
    }
    colors = [COLORS['emerald'], COLORS['violet'], COLORS['sky'],
              COLORS['amber'], COLORS['rose'], COLORS['slate']]

    fig, ax = plt.subplots(figsize=(7.2, 3.8))
    for (name, vals), c in zip(series.items(), colors):
        ax.plot(months, vals, marker='o', linewidth=2.0, markersize=5,
                color=c, label=name)
        # Annotate last point
        ax.annotate(f'{vals[-1]}', (months[-1], vals[-1]),
                    textcoords='offset points', xytext=(6, 0),
                    fontsize=8, color=c, va='center', fontweight='bold')

    ax.set_xlabel('Observation month')
    ax.set_ylabel('Aggregated demand count')
    ax.set_title('Six-month skill demand trend (aggregated across 4 industries)')
    ax.legend(loc='upper left', ncol=3, fontsize=8, frameon=False)
    ax.set_ylim(20, 100)
    plt.tight_layout()
    out = os.path.join(FIG_DIR, 'skill-demand-trend.png')
    plt.savefig(out, bbox_inches='tight', facecolor='white')
    plt.close()
    print(f"  ✓ {os.path.basename(out)}")

# ==================================================================
# Figure 7: Database table sizes / data volume
# ==================================================================
def fig_data_volume():
    tables = ['skills', 'subjects', 'subject_skills', 'students', 'student_skills',
              'opportunities', 'opportunity_skills', 'applications', 'skill_demand',
              'placements', 'recommendations', 'assessments']
    counts = [56, 540, 600, 24, 130, 20, 60, 50, 240, 12, 0, 60]
    colors = [COLORS['emerald']] * 12

    fig, ax = plt.subplots(figsize=(7.0, 3.4))
    bars = ax.barh(tables[::-1], counts[::-1], color=colors[::-1],
                   edgecolor='white', linewidth=1.0)
    for bar, c in zip(bars, counts[::-1]):
        if c > 0:
            ax.text(c + 6, bar.get_y() + bar.get_height() / 2,
                    f'{c}', va='center', fontsize=8, fontweight='bold')
    ax.set_xlabel('Records seeded')
    ax.set_title('Seeded data volume by table (development database)')
    ax.set_xlim(0, max(counts) * 1.18)
    ax.tick_params(axis='y', labelsize=8)
    plt.tight_layout()
    out = os.path.join(FIG_DIR, 'data-volume.png')
    plt.savefig(out, bbox_inches='tight', facecolor='white')
    plt.close()
    print(f"  ✓ {os.path.basename(out)}")

if __name__ == '__main__':
    print("Generating results charts...")
    fig_ai_latency()
    fig_application_funnel()
    fig_skill_demand()
    fig_data_volume()
    print("Done.")
