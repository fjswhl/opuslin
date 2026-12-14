"""Movement counts in sonata order, including the Waldstein introduction as II."""
# IMSLP page, number of movements, familiar Chinese title
SONATAS = {
    page: (number, count, f"第 {number} 钢琴奏鸣曲" + (f"《{nickname}》" if nickname else ""))
    for number, (page, count, nickname) in enumerate((
        (1446, 4, ""),  # Op.2 No.1
        (1413, 4, ""),  # Op.2 No.2
        (1414, 4, ""),  # Op.2 No.3
        (1406, 4, ""),  # Op.7
        (1407, 3, ""),  # Op.10 No.1
        (35850, 3, ""),  # Op.10 No.2
        (1409, 4, ""),  # Op.10 No.3
        (1410, 3, "悲怆"),  # Op.13
        (1411, 3, ""),  # Op.14 No.1
        (1412, 3, ""),  # Op.14 No.2
        (1425, 4, ""),  # Op.22
        (1454, 4, "葬礼进行曲"),  # Op.26
        (1457, 4, ""),  # Op.27 No.1
        (1458, 3, "月光"),  # Op.27 No.2
        (1460, 4, "田园"),  # Op.28
        (1461, 3, ""),  # Op.31 No.1
        (1462, 3, "暴风雨"),  # Op.31 No.2
        (1469, 4, "狩猎"),  # Op.31 No.3
        (1471, 2, ""),  # Op.49 No.1
        (1473, 2, ""),  # Op.49 No.2
        (1474, 3, "华尔斯坦"),  # Op.53
        (1475, 2, ""),  # Op.54
        (1480, 3, "热情"),  # Op.57
        (1481, 2, ""),  # Op.78
        (1482, 3, ""),  # Op.79
        (1483, 3, "告别"),  # Op.81a
        (1484, 2, ""),  # Op.90
        (1485, 4, ""),  # Op.101
        (1486, 4, "槌子键琴"),  # Op.106
        (1487, 3, ""),  # Op.109
        (1488, 3, ""),  # Op.110
        (1489, 2, ""),  # Op.111
    ), 1)
}
