class EnumClass {
    // 房间状态
    ROOM_STATE: enumType = {
        0: '空置',
        1: '入住中',
        2: '已预定',
        3: '禁用',
        4: '预退',

        '0_c': 'green',
        '1_c': 'blue',
        '2_c': 'orange',
        '3_c': 'grey',
        '4_c': 'purple',
    }

    // 证件类型
    IDCARD_TYPE: enumType = {
        '0': '身份证',
        '1': '护照',
        'B': '港澳通行证',
        'C': '入台证'
    }

    // 获取枚举
    get(name: string) {
        return (this as any)[name]
    }

    getSelect(name: string) {
        const arr = Object.entries(this.get(name))
        const option = Object.fromEntries(arr.splice(0, arr.length / 2))
        return option
    }
}

export default new EnumClass();