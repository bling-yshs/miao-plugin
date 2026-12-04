/**
 * 角色别名及角色ID相关
 * */
import lodash from 'lodash'
import { Data, Format, Meta } from '#miao'

async function init () {
  let { diyCfg } = await Data.importCfg('character')
  let meta = Meta.create('gs', 'char')
  let customChars = {}
  let customAlias = {}
  lodash.forEach(diyCfg.customCharacters, (alias, id) => {
    let charId = meta.getId(id)
    if (!charId) {
      customChars[id] = {
        id,
        name: alias[0]
      }
    }
    customAlias[id] = alias.join(',')
  })
  meta.addData(customChars)
  meta.addAlias(customAlias)
}

await init()

// 含加强数据（Pro）的星铁角色原版id
const enhancedCharIds = [1212, 1205, 1005, 1006, 1004, 1102, 1217, 1310, 1306, 1307]
// 查询原版角色使用的名称后缀，如：流萤old
const oldSuffix = /old$/i

const CharId = {
  enhancedCharIds,

  getId (ds = '', game = '', elem = '') {
    if (!ds) {
      return false
    }
    if (lodash.isObject(ds)) {
      let em = Format.elem(ds.elem || ds.element)
      for (let key of ['id', 'name']) {
        if (!ds[key]) continue
        let ret = CharId.getId(ds[key], game, em || '')
        if (ret) return ret
      }
      return false
    }

    const ret = (data, game = 'gs', em = '') => {
      let { id, name, elem } = data
      return { id, data, name, game, elem: em || elem }
    }

    let match = Meta.matchGame(game, 'char', ds)
    let forceBase = false
    if (!match && lodash.isString(ds) && oldSuffix.test(lodash.trim(ds))) {
      match = Meta.matchGame(game, 'char', lodash.trim(ds).replace(oldSuffix, ''))
      forceBase = !!match
    }
    if (match) {
      // 按名称查询星铁加强角色时默认取加强版本，带 old 后缀时取原版本；按 id 查询不做转换
      if (match.game === 'sr' && lodash.isString(ds) && !/^\d+$/.test(lodash.trim(ds))) {
        let formData = CharId.getSrFormData(match.id, forceBase)
        if (formData) {
          return ret(formData, 'sr', elem)
        }
      }
      return ret(match.data, match.game, elem)
    }
    if (game !== 'sr') {
      // 尝试使用元素起始匹配
      let em = Format.matchElem(ds, '', true)
      if (em) {
        let match = Meta.getData('gs', 'char', em.name)
        if (match && CharId.isTraveler(match.id)) {
          return ret(match.data, 'gs', em.elem)
        }
      }
    }
    // 无匹配结果
    return false
  },

  /**
   * 获取星铁加强角色指定形态的元数据
   * @param {string|number} id 匹配到的角色id
   * @param {boolean} forceBase 是否取原版本，否则取加强版本
   * @returns {object|false} 目标形态元数据，无需转换时返回 false
   */
  getSrFormData (id, forceBase = false) {
    id = id * 1
    let baseId = enhancedCharIds.includes(id - 1000) ? id - 1000 : id
    if (!enhancedCharIds.includes(baseId)) {
      return false
    }
    let targetId = forceBase ? baseId : baseId + 1000
    if (targetId === id) {
      return false
    }
    return Meta.getData('sr', 'char', targetId) || false
  },

  /**
   * 是否为星铁加强角色的原版本（存在对应加强版本）
   * @param {string|number} id 角色id
   * @returns {boolean}
   */
  isSrEnhancedBase (id) {
    id = id * 1
    return enhancedCharIds.includes(id) && !!Meta.getData('sr', 'char', id + 1000)
  },

  getRandomId (game = 'gs') {
    let meta = Meta.create(game, 'char')
    let ids = meta.getIds()
    if (game === 'gs') {
      ids = lodash.filter(ids, (id) => /^\d+$/.test(id))
    }
    return lodash.sample(ids)
  },

  isTraveler (id) {
    if (id) {
      return [10000007, 10000005, 20000000].includes(id * 1)
    }
    return false
  },

  isTrailblazer (id) {
    if (id) {
      return [8001, 8002, 8003, 8004, 8005, 8006, 8007, 8008, 8009, 8010, 8011, 8012, 8013, 8014, 8015, 8016, 8017, 8018].includes(id * 1)
    }
    return false
  }

}
export default CharId
