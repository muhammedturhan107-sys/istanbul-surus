#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "IstanbulExplorerCharacter.generated.h"
class USpringArmComponent;
class UCameraComponent;
UCLASS()
class PUYNAISTANBULCITY_API AIstanbulExplorerCharacter : public ACharacter
{
    GENERATED_BODY()
public:
    AIstanbulExplorerCharacter();
    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;
    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Camera")
    TObjectPtr<USpringArmComponent> CameraBoom;
    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Camera")
    TObjectPtr<UCameraComponent> FollowCamera;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Controls")
    bool bInvertLookX = false;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Controls")
    bool bInvertLookY = false;
    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Controls", meta=(ClampMin="0.1", ClampMax="4.0"))
    float LookSensitivity = 1.0f;
protected:
    void MoveForward(float Value);
    void MoveRight(float Value);
    void TurnCamera(float Value);
    void LookCamera(float Value);
};