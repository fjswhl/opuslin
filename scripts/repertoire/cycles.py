"""Reviewed movement boundaries and cross-opus piano cycles."""
from snapshot import read_table

# The catalogue uses K.310 for No.8 and K.311 for No.9. K.494 is the finale
# of No.15. Keep the page IDs in sonata order, independent of source filenames.
MOZART = {
    page: (number, f"K. {k}")
    for number, (page, k) in enumerate((
        (1830, 279), (1832, 280), (1834, 281), (1836, 282), (1837, 283),
        (1839, 284), (1840, 309), (1843, 310), (1842, 311), (1845, 330),
        (1846, 331), (1848, 332), (1849, 333), (1852, 457), (1854, "533/494"),
        (1855, 545), (1857, 570), (1859, 576),
    ), 1)
}

# Subsets only constrain playback across albums. Work coverage counts each
# position once, including all five Morceaux de fantaisie on their own page.
SUBSETS = {5664: (2,)}
CYCLES = (
    ("mozart-sonatas", "18 首钢琴奏鸣曲", "18 Piano Sonatas", tuple(MOZART), 54),
    ("schubert-impromptus", "8 首即兴曲", "8 Impromptus", (2062, 2063), 8),
    ("rachmaninoff-preludes", "24 首前奏曲", "24 Preludes", (5664, 2017, 2018), 24),
)

# Match the edition at each position, including Mutopia 356/358 for K.457.
# In the snapshot K.282 has two separate minuets and K.331 lacks tempo marks.
MOVEMENT_TITLES = {
    (1834, 3): "Rondeau. Allegro",
    (1836, 2): "Menuetto I & II",
    (1839, 2): "Rondeau en polonaise. Andante",
    (1839, 3): "Tema con variazioni. Andante",
    (1840, 3): "Rondeau. Allegretto grazioso",
    (1842, 3): "Rondeau. Allegro",
    (1846, 1): "Andante grazioso con variazioni",
    (1846, 2): "Menuetto & Trio",
    (1846, 3): "Alla turca. Allegretto",
    (1852, 1): "Molto allegro",
    (1852, 3): "Allegro assai",
    (1854, 3): "Rondo. Allegretto (K. 494)",
}


def movements():
    """Use performed movements for both coverage and display, preserving the snapshot."""
    for row in read_table("sections"):
        if row["page_id"] == "1836":
            if row["position"] == "3":
                continue
            if row["position"] == "4":
                row["position"] = "3"
        key = (int(row["page_id"]), int(row["position"]))
        if key in MOVEMENT_TITLES:
            row["title"] = MOVEMENT_TITLES[key]
        yield row
