using UnrealBuildTool;
public class PuynaIstanbulCity : ModuleRules
{
    public PuynaIstanbulCity(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new string[] {
            "Core", "CoreUObject", "Engine", "InputCore", "UMG", "Slate", "SlateCore"
        });
        PrivateDependencyModuleNames.AddRange(new string[] { });
    }
}