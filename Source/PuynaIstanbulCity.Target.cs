using UnrealBuildTool;
using System.Collections.Generic;
public class PuynaIstanbulCityTarget : TargetRules
{
    public PuynaIstanbulCityTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V4;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_4;
        ExtraModuleNames.Add("PuynaIstanbulCity");
    }
}