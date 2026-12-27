#include "IstanbulGameMode.h"
#include "IstanbulExplorerCharacter.h"
AIstanbulGameMode::AIstanbulGameMode()
{
    DefaultPawnClass = AIstanbulExplorerCharacter::StaticClass();
}