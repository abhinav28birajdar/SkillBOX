module.exports = ({config}) => {
 const projectId=process.env.EXPO_PUBLIC_EAS_PROJECT_ID
 if(['release-apk','production','ios-distribution'].includes(process.env.EAS_BUILD_PROFILE))require('./scripts/check-config.cjs')
 return {...config, extra:{...config.extra,...(projectId?{eas:{projectId}}:{})}}
}
